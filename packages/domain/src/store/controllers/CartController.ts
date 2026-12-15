import {CartItemType, CartType, Params, Response, RouteDefinition, ROUTES} from '@northernexplorer/types';
import {BaseController} from '../../core/BaseController';
import {AuthContext} from '../../core/types';
import {PermissionService} from '../../user/services/PermisionService';
import {Cart} from '../entities/Cart';

type Route<M extends keyof ROUTES['store']['CartController']> = RouteDefinition<'store', 'CartController'>[M];
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const postalCodePattern = /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z] ?\d[ABCEGHJ-NPRSTV-Z]\d$/i;

const isUuid = (value: string) => uuidPattern.test(value);

export class CartController extends BaseController {
	private permissionService = new PermissionService();

	async get(params: Params<Route<'get'>>, auth?: AuthContext): Promise<Response<Route<'get'>>> {
		const {userId} = this.permissionService.isLoggedIn(auth);
		return this.toCartType(await this.repos.cart.getOwned(userId));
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
		if (!/^(CA|Canada)$/i.test(country.trim())) throw new Error('Checkout is available only in Canada');
		if (!postalCodePattern.test(postalCode.trim())) throw new Error('Invalid Canadian postal code');
		return this.repos.cart.checkout(userId, this.repos.product, params);
	}

	private toCartType(cart: Cart): CartType {
		const items: CartItemType[] = cart.items.getItems().map(item => ({productId: item.product.id, quantity: item.quantity}));
		return {userId: cart.user.id, items};
	}

	private validateProductId(productId: string): void {
		if (!isUuid(productId)) throw new Error('Invalid product identifier');
	}
}
