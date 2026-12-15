import {OrderStatusEnum, OrderType} from '@northernexplorer/types';
import {BaseRepository} from '../../core/BaseRepository';
import {Order} from '../entities/Order';

export class OrderRepository extends BaseRepository<Order> {
	async getAll(): Promise<OrderType[]> {
		const orders = await this.find({}, {populate: ['user', 'items'], orderBy: {createdAt: 'desc', id: 'asc'}});
		return orders.map(order => this.toOrderType(order));
	}

	async getForUser(userId: string): Promise<OrderType[]> {
		const orders = await this.find({user: {id: userId}}, {populate: ['user', 'items'], orderBy: {createdAt: 'desc', id: 'asc'}});
		return orders.map(order => this.toOrderType(order));
	}

	private toOrderType(order: Order): OrderType {
		return {
			id: order.id,
			status: order.status,
			createdAt: order.createdAt,
			shippingAddress: order.shippingAddress,
			paymentMethod: order.paymentMethod,
			pricing: order.pricing,
			discountCode: order.discountCode,
			discountKind: order.discountKind,
			discountTarget: order.discountTarget,
			discountValue: order.discountValue,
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
					imageUrl: item.imageUrl,
					quantity: item.quantity,
				})),
		};
	}

	async updateStatus(id: string, status: OrderStatusEnum): Promise<void> {
		if (!Object.values(OrderStatusEnum).includes(status)) throw new Error('Invalid order status');
		const order = await this.findOne({id});
		if (!order) throw new Error('Order not found');
		order.status = status;
		await this.flush();
	}
}
