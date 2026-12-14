import {OrderType} from '@northernexplorer/types';
import {BaseRepository} from '../../core/BaseRepository';
import {Order} from '../entities/Order';

export class OrderRepository extends BaseRepository<Order> {
	async getAll(): Promise<OrderType[]> {
		const orders = await this.find({}, {populate: ['user', 'items'], orderBy: {createdAt: 'desc', id: 'asc'}});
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
			items: [...order.items.getItems()]
				.sort((a, b) => a.id.localeCompare(b.id))
				.map(item => ({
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
