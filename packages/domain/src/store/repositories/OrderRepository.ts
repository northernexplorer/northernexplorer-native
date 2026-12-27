import {OrderStatusEnum, OrderType} from '@northernexplorer/types';
import {BaseRepository} from '../../core/BaseRepository';
import {Order} from '../entities/Order';
import {SquareCheckoutService} from '../services/SquareCheckoutService';

export class OrderRepository extends BaseRepository<Order> {
	private squareCheckout = new SquareCheckoutService();

	async getAll(): Promise<OrderType[]> {
		const orders = await this.find({}, {populate: ['user', 'items'], orderBy: {createdAt: 'desc', id: 'asc'}});
		await this.reconcileSquarePayments(orders);
		return orders.map(order => this.toOrderType(order));
	}

	async getForUser(userId: string): Promise<OrderType[]> {
		const orders = await this.find({user: {id: userId}}, {populate: ['user', 'items'], orderBy: {createdAt: 'desc', id: 'asc'}});
		await this.reconcileSquarePayments(orders);
		return orders.map(order => this.toOrderType(order));
	}

	private toOrderType(order: Order): OrderType {
		return {
			id: order.id,
			status: order.status,
			createdAt: order.createdAt,
			shippingAddress: order.shippingAddress,
			paymentUrl: order.paymentUrl,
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

	private async reconcileSquarePayments(orders: Order[]): Promise<void> {
		const candidates = orders.filter(order => order.status === OrderStatusEnum.Pending && order.squareOrderId && order.pricing);
		const paidOrders = await Promise.all(
			candidates.map(async order => {
				try {
					return (await this.squareCheckout.isPaymentComplete(order.id, order.squareOrderId!, Math.round(order.pricing!.total * 100)))
						? order
						: null;
				} catch {
					return null;
				}
			}),
		);
		const paid = paidOrders.filter((order): order is Order => order !== null);
		if (!paid.length) return;
		for (const order of paid) order.status = OrderStatusEnum.Paid;
		await this.flush();
	}

	async updateStatus(id: string, status: OrderStatusEnum): Promise<void> {
		if (!Object.values(OrderStatusEnum).includes(status)) throw new Error('Invalid order status');
		const order = await this.findOne({id});
		if (!order) throw new Error('Order not found');
		order.status = status;
		await this.flush();
	}

	async deleteById(id: string): Promise<void> {
		const order = await this.findOne({id});
		if (!order) throw new Error('Order not found');
		this.remove(order);
		await this.flush();
	}
}
