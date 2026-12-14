import {Params, Response, RouteDefinition, ROUTES} from '@northernexplorer/types';
import {BaseController} from '../../core/BaseController';
import {AuthContext} from '../../core/types';
import {PermissionService} from '../../user/services/PermisionService';
import {Order} from '../entities/Order';
import {OrderItem} from '../entities/OrderItem';

type Route<M extends keyof ROUTES['store']['OrderController']> = RouteDefinition<'store', 'OrderController'>[M];

export class OrderController extends BaseController {
	private permissionService = new PermissionService();

	async getAll(params: Params<Route<'getAll'>>, auth?: AuthContext): Promise<Response<Route<'getAll'>>> {
		this.permissionService.isLoggedIn(auth);
		this.permissionService.canAccessAdmin(auth);
		const em = this.repos.user.getEntityManager();
		const orders = await em.find(Order, {}, {populate: ['user'], orderBy: {createdAt: 'desc', id: 'asc'}});
		if (!orders.length) return [];
		const items = await em.find(OrderItem, {order: {$in: orders.map(order => order.id)}}, {orderBy: {id: 'asc'}});
		const itemsByOrder = new Map<string, OrderItem[]>();
		for (const item of items) {
			const orderItems = itemsByOrder.get(item.order.id) ?? [];
			orderItems.push(item);
			itemsByOrder.set(item.order.id, orderItems);
		}
		return orders.map(order => ({
			id: order.id,
			createdAt: order.createdAt,
			purchaser: {
				id: order.user.id,
				firstName: order.user.firstName,
				lastName: order.user.lastName,
				username: order.user.username,
				email: order.user.email,
			},
			items: (itemsByOrder.get(order.id) ?? []).map(item => ({
				id: item.id,
				productId: item.productId,
				name: item.name,
				description: item.description,
				price: item.price,
				currencyCode: item.currencyCode,
				imageUrl: item.imageUrl,
				quantity: item.quantity,
			})),
		}));
	}
}
