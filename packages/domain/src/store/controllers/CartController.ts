import {Params, Response, RouteDefinition, ROUTES} from '@northernexplorer/types';
import {Repositories} from '../../core/repositories';
import {BaseController} from '../../core/BaseController';
import {Cart, isUuid} from '../entities/Cart';

type Route<M extends keyof ROUTES['store']['CartController']> = RouteDefinition<'store', 'CartController'>[M];

export class CartController extends BaseController {
	constructor(repos: Repositories) {
		super(repos);
	}

	async save(params: Params<Route<'save'>>): Promise<Response<Route<'save'>>> {
		const input: unknown = params;
		if (typeof input !== 'object' || input === null || Array.isArray(input)) throw new Error('Invalid cart payload');
		const cartParams = input as Params<Route<'save'>>;
		const items = Cart.validateItems(cartParams.items);

		if (cartParams.id === undefined) {
			const cart = new Cart(items);
			this.persist(cart);
			await this.flush();
			return {id: cart.id};
		}

		if (!isUuid(cartParams.id)) throw new Error('Invalid cart identifier');
		const cart = await this.repos.user.getEntityManager().findOne(Cart, {id: cartParams.id});
		if (!cart) throw new Error('Cart not found');

		cart.updateItems(items);
		await this.flush();
		return {id: cart.id};
	}
}
