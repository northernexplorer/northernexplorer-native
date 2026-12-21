import {CartCheckoutParams, StatusEnum} from '@northernexplorer/types';
import {BaseRepository} from '../../core/BaseRepository';
import {Cart} from '../entities/Cart';
import {CartItem} from '../entities/CartItem';
import {Product} from '../entities/Product';
import {Order} from '../entities/Order';
import {OrderItem} from '../entities/OrderItem';
import {RateRepository} from '../../system/repositories/RateRepository';
import {CheckoutPricingService} from '../services/CheckoutPricingService';
import {SquareCheckoutProvider, SquareCheckoutService} from '../services/SquareCheckoutService';
import {DiscountCode} from '../entities/DiscountCode';
import {ProductRepository} from './ProductRepository';

export class CartRepository extends BaseRepository<Cart> {
	async getOwned(userId: string): Promise<Cart> {
		const cart = await this.findOne({user: userId}, {populate: ['items', 'discountCode']});
		if (!cart) throw new Error('Cart not found');
		return cart;
	}

	async add(userId: string, productId: string, products: ProductRepository): Promise<Cart> {
		return this.updateOwned(userId, async cart => {
			const product = await products.findOne({id: productId});
			if (!product) throw new Error('Product not found');
			if (product.status !== StatusEnum.InStock || product.inventoryCount < 1) throw new Error('Product is unavailable');
			const item = cart.items.getItems().find(item => item.product.id === product.id);
			if (item) {
				if (item.quantity >= product.inventoryCount) throw new Error('Requested quantity exceeds available stock');
				item.quantity += 1;
			} else {
				cart.items.add(new CartItem({cart, product, quantity: 1}));
			}
		});
	}

	async updateQuantity(userId: string, productId: string, quantity: number, products: ProductRepository): Promise<Cart> {
		return this.updateOwned(userId, async cart => {
			const item = cart.items.getItems().find(item => item.product.id === productId);
			if (!item) throw new Error('Cart item not found');
			if (quantity > item.quantity) {
				const product = await products.findOne({id: productId});
				if (!product || product.status !== StatusEnum.InStock || quantity > product.inventoryCount) {
					throw new Error('Requested quantity exceeds available stock');
				}
			}
			item.quantity = quantity;
		});
	}

	async removeItem(userId: string, productId: string): Promise<Cart> {
		return this.updateOwned(userId, cart => {
			const item = cart.items.getItems().find(item => item.product.id === productId);
			if (!item) throw new Error('Cart item not found');
			cart.items.remove(item);
		});
	}

	async setDiscount(userId: string, discount: DiscountCode | null): Promise<Cart> {
		return this.updateOwned(userId, cart => {
			cart.discountCode = discount;
		});
	}

	async checkout(
		userId: string,
		productRepository: ProductRepository,
		rates: RateRepository,
		params: CartCheckoutParams,
		squareCheckout?: SquareCheckoutProvider,
	): Promise<{id: string; paymentUrl: string | null}> {
		if (!['E_TRANSFER', 'SQUARE'].includes(params.paymentMethod)) throw new Error('Invalid payment method');
		const cart = await this.getOwned(userId);
		const items = [...cart.items.getItems()];
		if (!items.length) throw new Error('Cart is empty');
		const products: Product[] = [];
		for (const item of items) {
			const product = await productRepository.findOne({id: item.product.id});
			if (!product || product.status !== StatusEnum.InStock) throw new Error('Product is unavailable');
			if (item.quantity > product.inventoryCount) throw new Error('Requested quantity exceeds available stock');
			products.push(product);
		}
		const pricing = await new CheckoutPricingService().calculate(
			items.map((item, index) => ({product: products[index], quantity: item.quantity})),
			rates,
			cart.discountCode,
		);
		const order = new Order(cart.user);
		order.pricing = pricing;
		order.discountCode = cart.discountCode?.code ?? null;
		order.discountKind = cart.discountCode?.kind ?? null;
		order.discountTarget = cart.discountCode?.target ?? null;
		order.discountValue = cart.discountCode?.value ?? null;
		order.shippingAddress = {...params.shippingAddress};
		order.paymentMethod = params.paymentMethod;
		if (params.paymentMethod === 'SQUARE') {
			const paymentLink = await (squareCheckout ?? new SquareCheckoutService()).createPaymentLink(order.id, Math.round(pricing.total * 100));
			order.squareOrderId = paymentLink.squareOrderId;
			order.squarePaymentLinkId = paymentLink.paymentLinkId;
			order.paymentUrl = paymentLink.paymentUrl;
		}
		if (cart.discountCode) cart.discountCode.uses += 1;
		cart.discountCode = null;
		this.persist(order);
		for (const [index, item] of items.entries()) {
			const product = products[index];
			product.inventoryCount -= item.quantity;
			const orderItem = new OrderItem(order, product, item.quantity);
			this.persist(orderItem);
			cart.items.remove(item);
		}
		await this.flush();
		return {id: order.id, paymentUrl: order.paymentUrl};
	}

	private async updateOwned(userId: string, updateCart: (cart: Cart) => Promise<void> | void): Promise<Cart> {
		const cart = await this.getOwned(userId);
		await updateCart(cart);
		await this.flush();
		return cart;
	}
}
