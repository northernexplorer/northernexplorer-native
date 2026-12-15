import assert from 'node:assert/strict';
import {test} from 'node:test';
import {OrderController} from './OrderController.ts';
import {Order} from '../entities/Order.ts';
import {OrderRepository} from '../repositories/OrderRepository.ts';

test('only authenticated admins can list orders', async () => {
	let calls = 0;
	const orders = [{id: 'order-1'}];
	const controller = new OrderController({
		order: {
			getAll: async () => {
				calls++;
				return orders;
			},
		},
	});
	const auth = {userId: 'admin', email: 'admin@example.com', roles: ['Admin'], ipAddress: '127.0.0.1'};
	for (const invalid of [undefined, {...auth, roles: []}, {...auth, userId: undefined}, {...auth, email: undefined}]) {
		await assert.rejects(controller.getAll({}, invalid));
	}
	assert.equal(calls, 0);
	assert.equal(await controller.getAll({}, auth), orders);
	assert.equal(calls, 1);
});

test('admins can persist each order status and see it in the listing', async () => {
	const user = {id: 'user', firstName: 'A', lastName: 'B', username: 'ab', email: 'a@example.com'};
	const order = new Order(user);
	order.shippingAddress = {fullName: 'Ada', line1: '1 Main', line2: '', city: 'Ottawa', region: 'ON', postalCode: 'K1A 0B1', country: 'CA'};
	order.paymentMethod = 'E_TRANSFER';
	order.pricing = {subtotal: 20, shipping: 10, gst: 1.5, total: 31.5, totalWeightGrams: 1000, shippingRate: 10, gstRate: 0.05};
	assert.equal(order.status, 'Pending');
	let savedStatus = order.status;
	let flushes = 0;
	const em = {
		findOne: async (entity, where) => (where.id === order.id ? order : null),
		find: async () => [order],
		flush: async () => {
			savedStatus = order.status;
			flushes++;
		},
	};
	const controller = new OrderController({order: new OrderRepository(em, Order)});
	const auth = {userId: 'admin', email: 'admin@example.com', roles: ['Admin'], ipAddress: '127.0.0.1'};
	for (const status of ['Paid', 'Shipped', 'Delivered', 'Canceled', 'Pending']) {
		await controller.updateStatus({id: order.id, status}, auth);
		assert.equal(savedStatus, status);
		assert.equal((await controller.getAll({}, auth))[0].status, status);
		assert.deepEqual((await controller.getAll({}, auth))[0].shippingAddress, order.shippingAddress);
		assert.equal((await controller.getAll({}, auth))[0].paymentMethod, 'E_TRANSFER');
		assert.deepEqual((await controller.getAll({}, auth))[0].pricing, order.pricing);
	}
	assert.equal(flushes, 5);
	await assert.rejects(controller.updateStatus({id: 'missing', status: 'Paid'}, auth));
	await assert.rejects(controller.updateStatus({id: order.id, status: 'Invalid'}, auth));
	await assert.rejects(controller.updateStatus({id: order.id, status: 'Complete'}, auth));
	assert.equal(flushes, 5);
});

test('admin listing returns null shipping and payment details for legacy orders', async () => {
	const order = new Order({id: 'user', firstName: 'A', lastName: 'B', username: 'ab', email: 'a@example.com'});
	const controller = new OrderController({order: new OrderRepository({find: async () => [order]}, Order)});
	const auth = {userId: 'admin', email: 'admin@example.com', roles: ['Admin'], ipAddress: '127.0.0.1'};
	const [result] = await controller.getAll({}, auth);
	assert.equal(result.shippingAddress, null);
	assert.equal(result.paymentMethod, null);
	assert.equal(result.pricing, null);
});

test('only authenticated admins can change order status', async () => {
	let calls = 0;
	const controller = new OrderController({order: {updateStatus: async () => calls++}});
	const auth = {userId: 'admin', email: 'admin@example.com', roles: ['Admin'], ipAddress: '127.0.0.1'};
	for (const invalid of [undefined, {...auth, roles: []}, {...auth, userId: undefined}, {...auth, email: undefined}]) {
		await assert.rejects(controller.updateStatus({id: 'order-1', status: 'Paid'}, invalid));
	}
	assert.equal(calls, 0);
});
