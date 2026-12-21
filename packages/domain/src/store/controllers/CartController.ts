import {CartItemType, CartType, Params, Response, RouteDefinition, ROUTES} from '@northernexplorer/types';
import {BaseController} from '../../core/BaseController';
import {AuthContext} from '../../core/types';
import {PermissionService} from '../../user/services/PermisionService';
import {Cart} from '../entities/Cart';
import {Product} from '../entities/Product';
import {CheckoutPricingError, CheckoutPricingService} from '../services/CheckoutPricingService';
import {Repositories} from '../../core/repositories';
import {SquareCheckoutProvider} from '../services/SquareCheckoutService';

type Route<M extends keyof ROUTES['store']['CartController']> = RouteDefinition<'store', 'CartController'>[M];
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const postalCodePattern = /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z] ?\d[ABCEGHJ-NPRSTV-Z]\d$/i;

const isUuid = (value: string) => uuidPattern.test(value);

export class CartController extends BaseController {
	private permissionService = new PermissionService();
	private pricingService = new CheckoutPricingService();

	constructor(
		repos: Repositories,
		private squareCheckout?: SquareCheckoutProvider,
	) {
		super(repos);
	}

	async get(params: Params<Route<'get'>>, auth?: AuthContext): Promise<Response<Route<'get'>>> {
		const {userId} = this.permissionService.isLoggedIn(auth);
		const cart = await this.repos.cart.getOwned(userId);
		const items = await Promise.all(
			cart.items.getItems().map(async item => {
				const product = await this.repos.product.findOne({id: item.product.id});
				return {product, quantity: item.quantity};
			}),
		);
		const result = {...this.toCartType(cart), pricing: null};
		if (!items.length || !items.every((item): item is {product: Product; quantity: number} => !!item.product)) return result;
		try {
			return {...result, pricing: await this.pricingService.calculate(items, this.repos.rate, cart.discountCode)};
		} catch (error) {
			if (error instanceof CheckoutPricingError) return result;
			throw error;
		}
	}

	async add(params: Params<Route<'add'>>, auth?: AuthContext): Promise<Response<Route<'add'>>> {
		this.validateProductId(params.productId);

		const {userId} = this.permissionService.isLoggedIn(auth);
		return this.toCartType(await this.repos.cart.add(userId, params.productId, this.repos.product));
	}

	async update(params: Params<Route<'update'>>, auth?: AuthContext): Promise<Response<Route<'update'>>> {
		this.validateProductId(params.productId);
		if (!Number.isSafeInteger(params.quantity) || params.quantity < 1) throw new Error('Cart quantity must be a positive integer');

		const {userId} = this.permissionService.isLoggedIn(auth);
		return this.toCartType(await this.repos.cart.updateQuantity(userId, params.productId, params.quantity, this.repos.product));
	}

	async remove(params: Params<Route<'remove'>>, auth?: AuthContext): Promise<Response<Route<'remove'>>> {
		this.validateProductId(params.productId);

		const {userId} = this.permissionService.isLoggedIn(auth);
		return this.toCartType(await this.repos.cart.removeItem(userId, params.productId));
	}

	async checkout(params: Params<Route<'checkout'>>, auth?: AuthContext): Promise<Response<Route<'checkout'>>> {
		const {userId} = this.permissionService.isLoggedIn(auth);
		const {country, postalCode} = params.shippingAddress;
		const paymentMethod: unknown = params.paymentMethod;
		if (paymentMethod !== 'SQUARE') throw new Error('Invalid payment method');
		if (!/^(CA|Canada)$/i.test(country.trim())) throw new Error('Checkout is available only in Canada');
		if (!postalCodePattern.test(postalCode.trim())) throw new Error('Invalid Canadian postal code');
		return this.repos.cart.checkout(userId, this.repos.product, this.repos.rate, params, this.squareCheckout);
	}

	async applyDiscount(params: Params<Route<'applyDiscount'>>, auth?: AuthContext): Promise<Response<Route<'applyDiscount'>>> {
		const {userId} = this.permissionService.isLoggedIn(auth);
		const discount = await this.repos.discountCode.findOne({code: params.code.trim().toUpperCase()});
		if (!discount) throw new Error('We couldn’t find that discount code. Please check and try again.');
		if (discount.uses >= discount.limit) throw new Error('This discount code has reached its usage limit.');
		return this.toCartType(await this.repos.cart.setDiscount(userId, discount));
	}

	async removeDiscount(params: Params<Route<'removeDiscount'>>, auth?: AuthContext): Promise<Response<Route<'removeDiscount'>>> {
		const {userId} = this.permissionService.isLoggedIn(auth);
		return this.toCartType(await this.repos.cart.setDiscount(userId, null));
	}

	private toCartType(cart: Cart): CartType {
		const items: CartItemType[] = cart.items.getItems().map(item => ({productId: item.product.id, quantity: item.quantity}));
		return {userId: cart.user.id, items, discountCode: cart.discountCode?.code ?? null};
	}

	private validateProductId(productId: string): void {
		if (!isUuid(productId)) throw new Error('Invalid product identifier');
	}
}
