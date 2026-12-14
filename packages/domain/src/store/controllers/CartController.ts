import {LockMode} from '@mikro-orm/core';
import {CartItemType, CartType, Params, Response, RouteDefinition, ROUTES, StatusEnum} from '@northernexplorer/types';
import {Repositories} from '../../core/repositories';
import {BaseController} from '../../core/BaseController';
import {AuthContext} from '../../core/types';
import {PermissionService} from '../../user/services/PermisionService';
import {Cart} from '../entities/Cart';
import {CartItem} from '../entities/CartItem';
import {Product} from '../entities/Product';
import {Order} from '../entities/Order';
import {OrderItem} from '../entities/OrderItem';

type Route<M extends keyof ROUTES['store']['CartController']> = RouteDefinition<'store', 'CartController'>[M];
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const isUuid = (value: string) => uuidPattern.test(value);

export class CartController extends BaseController {
	private permissionService = new PermissionService();

	constructor(repos: Repositories) {
		super(repos);
	}

	async get(_params: Params<Route<'get'>>, auth?: AuthContext): Promise<Response<Route<'get'>>> {
		const {userId} = this.permissionService.isLoggedIn(auth);
		const cart = await this.repos.user.getEntityManager().findOne(Cart, {user: userId}, {populate: ['items']});
		if (!cart) throw new Error('Cart not found');

		return this.toCartType(cart);
	}

	async add(params: Params<Route<'add'>>, auth?: AuthContext): Promise<Response<Route<'add'>>> {
		this.validateProductId(params.productId);

		return this.updateOwnedCart(auth, async (em, cart) => {
			const product = await em.findOne(Product, {id: params.productId}, {lockMode: LockMode.PESSIMISTIC_READ});
			if (!product) throw new Error('Product not found');
			if (product.status !== StatusEnum.InStock || product.inventoryCount < 1) throw new Error('Product is unavailable');

			const existingItem = cart.items.getItems().find(item => item.product.id === product.id);
			if (existingItem) {
				if (existingItem.quantity >= product.inventoryCount) throw new Error('Requested quantity exceeds available stock');
				existingItem.quantity += 1;
			} else {
				cart.items.add(new CartItem({cart, product, quantity: 1}));
			}
		});
	}

	async update(params: Params<Route<'update'>>, auth?: AuthContext): Promise<Response<Route<'update'>>> {
		this.validateProductId(params.productId);
		if (!Number.isSafeInteger(params.quantity) || params.quantity < 1) throw new Error('Cart quantity must be a positive integer');

		return this.updateOwnedCart(auth, async (em, cart) => {
			const item = cart.items.getItems().find(cartItem => cartItem.product.id === params.productId);
			if (!item) throw new Error('Cart item not found');

			if (params.quantity > item.quantity) {
				const product = await em.findOne(Product, {id: params.productId}, {lockMode: LockMode.PESSIMISTIC_READ});
				if (!product || product.status !== StatusEnum.InStock || params.quantity > product.inventoryCount) {
					throw new Error('Requested quantity exceeds available stock');
				}
			}

			item.quantity = params.quantity;
		});
	}

	async remove(params: Params<Route<'remove'>>, auth?: AuthContext): Promise<Response<Route<'remove'>>> {
		this.validateProductId(params.productId);

		return this.updateOwnedCart(auth, (_em, cart) => {
			const item = cart.items.getItems().find(cartItem => cartItem.product.id === params.productId);
			if (!item) throw new Error('Cart item not found');
			cart.items.remove(item);
		});
	}

	async checkout(_params: Params<Route<'checkout'>>, auth?: AuthContext): Promise<Response<Route<'checkout'>>> {
		const {userId} = this.permissionService.isLoggedIn(auth);
		const em = this.repos.user.getEntityManager();
		return em.transactional(async transaction => {
			const cart = await transaction.findOne(Cart, {user: userId}, {populate: ['items'], lockMode: LockMode.PESSIMISTIC_WRITE});
			if (!cart) throw new Error('Cart not found');
			const items = [...cart.items.getItems()].sort((a, b) => a.product.id.localeCompare(b.product.id));
			if (!items.length) throw new Error('Cart is empty');

			const products: Product[] = [];
			for (const item of items) {
				const product = await transaction.findOne(Product, {id: item.product.id}, {lockMode: LockMode.PESSIMISTIC_WRITE});
				if (!product || product.status !== StatusEnum.InStock) throw new Error('Product is unavailable');
				if (item.quantity > product.inventoryCount) throw new Error('Requested quantity exceeds available stock');
				products.push(product);
			}

			const order = new Order(cart.user);
			transaction.persist(order);
			for (const [index, item] of items.entries()) {
				const product = products[index];
				product.inventoryCount -= item.quantity;
				transaction.persist(new OrderItem(order, product, item.quantity));
				cart.items.remove(item);
			}
			await transaction.flush();
			return {id: order.id};
		});
	}

	private async updateOwnedCart(
		auth: AuthContext | undefined,
		updateCart: (em: ReturnType<Repositories['user']['getEntityManager']>, cart: Cart) => Promise<void> | void,
	): Promise<CartType> {
		const {userId} = this.permissionService.isLoggedIn(auth);
		const em = this.repos.user.getEntityManager();
		return em.transactional(async transaction => {
			const cart = await transaction.findOne(Cart, {user: userId}, {populate: ['items'], lockMode: LockMode.PESSIMISTIC_WRITE});
			if (!cart) throw new Error('Cart not found');

			await updateCart(transaction, cart);
			await transaction.flush();
			return this.toCartType(cart);
		});
	}

	private toCartType(cart: Cart): CartType {
		const items: CartItemType[] = cart.items.getItems().map(item => ({productId: item.product.id, quantity: item.quantity}));
		return {userId: cart.user.id, items};
	}

	private validateProductId(productId: string): void {
		if (!isUuid(productId)) throw new Error('Invalid product identifier');
	}
}
