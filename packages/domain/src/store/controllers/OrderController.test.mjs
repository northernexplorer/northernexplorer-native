import assert from 'node:assert/strict';
import {test} from 'node:test';
import {OrderController} from './OrderController.ts';
import {Order} from '../entities/Order.ts';
import {OrderItem} from '../entities/OrderItem.ts';
import {OrderRepository} from '../repositories/OrderRepository.ts';

test('order history requires authentication before querying', async () => {
	let calls = 0;
	const controller = new OrderController({order: {getForUser: async () => calls++}});
	const auth = {userId: 'user', email: 'user@example.com', roles: [], ipAddress: '127.0.0.1'};
	for (const invalid of [undefined, {...auth, userId: undefined}, {...auth, email: undefined}]) {
		await assert.rejects(controller.getMine({}, invalid));
	}
	assert.equal(calls, 0);
});

test('order history filters by authenticated user and returns order snapshots', async () => {
	const user = id => ({id, firstName: 'A', lastName: 'B', username: id, email: `${id}@example.com`});
	const first = new Order(user('first'));
	first.status = 'Shipped';
	first.shippingAddress = {fullName: 'Ada', line1: '1 Main', line2: '', city: 'Ottawa', region: 'ON', postalCode: 'K1A 0B1', country: 'CA'};
	first.pricing = {subtotal: 20, shipping: 10, gst: 1.5, total: 31.5, totalWeightGrams: 1000, shippingRate: 10, gstRate: 0.05};
	const item = new OrderItem(first, {id: 'product', name: 'Map', description: 'Paper map', price: '20.00', imageUrl: null}, 2);
	first.items.getItems = () => [item];
	const second = new Order(user('second'));
	const queries = [];
	const em = {
		find: async (entity, where, options) => {
			queries.push({where, options});
			return [first, second].filter(order => order.user.id === where.user?.id);
		},
	};
	const controller = new OrderController({order: new OrderRepository(em, Order)});
	const auth = id => ({userId: id, email: `${id}@example.com`, roles: [], ipAddress: '127.0.0.1'});
	const [result] = await controller.getMine({userId: 'second'}, auth('first'));
	assert.deepEqual(result, {
		id: first.id,
		status: 'Shipped',
		createdAt: first.createdAt,
		shippingAddress: first.shippingAddress,
		paymentUrl: null,
		pricing: first.pricing,
		discountCode: null,
		discountKind: null,
		discountTarget: null,
		discountValue: null,
		purchaser: user('first'),
		items: [{id: item.id, productId: 'product', name: 'Map', description: 'Paper map', price: '20.00', imageUrl: null, quantity: 2}],
	});
	assert.deepEqual(
		(await controller.getMine({}, auth('second'))).map(order => order.id),
		[second.id],
	);
	assert.deepEqual(await controller.getMine({}, {...auth('nobody'), roles: ['Admin']}), []);
	assert.deepEqual(
		queries.map(query => query.where),
		[{user: {id: 'first'}}, {user: {id: 'second'}}, {user: {id: 'nobody'}}],
	);
	assert.deepEqual(queries[0].options, {populate: ['user', 'items'], orderBy: {createdAt: 'desc', id: 'asc'}});
});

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
		assert.deepEqual((await controller.getAll({}, auth))[0].pricing, order.pricing);
	}
	assert.equal(flushes, 5);
	await assert.rejects(controller.updateStatus({id: 'missing', status: 'Paid'}, auth));
	await assert.rejects(controller.updateStatus({id: order.id, status: 'Invalid'}, auth));
	await assert.rejects(controller.updateStatus({id: order.id, status: 'Complete'}, auth));
	assert.equal(flushes, 5);
});

test('admin listing returns legacy orders without payment method details', async () => {
	const order = new Order({id: 'user', firstName: 'A', lastName: 'B', username: 'ab', email: 'a@example.com'});
	const controller = new OrderController({order: new OrderRepository({find: async () => [order]}, Order)});
	const auth = {userId: 'admin', email: 'admin@example.com', roles: ['Admin'], ipAddress: '127.0.0.1'};
	const [result] = await controller.getAll({}, auth);
	assert.equal(result.shippingAddress, null);
	assert.equal('paymentMethod' in result, false);
	assert.equal(result.paymentUrl, null);
	assert.equal(result.pricing, null);
});

test('order history reconciles Square payments by order ID and leaves legacy orders alone', async () => {
	const user = {id: 'user', firstName: 'A', lastName: 'B', username: 'ab', email: 'a@example.com'};
	const legacyOrder = new Order(user);
	legacyOrder.pricing = {subtotal: 20, shipping: 10, gst: 1.5, total: 31.5, totalWeightGrams: 1000, shippingRate: 10, gstRate: 0.05};
	const squareOrder = new Order(user);
	squareOrder.squareOrderId = 'square-order';
	squareOrder.pricing = {subtotal: 20, shipping: 10, gst: 1.5, total: 31.5, totalWeightGrams: 1000, shippingRate: 10, gstRate: 0.05};
	const calls = [];
	let flushes = 0;
	const repository = new OrderRepository(
		{
			find: async () => [legacyOrder, squareOrder],
			flush: async () => flushes++,
		},
		Order,
	);
	repository.squareCheckout = {
		isPaymentComplete: async (...args) => {
			calls.push(args);
			return true;
		},
	};
	const controller = new OrderController({order: repository});
	const auth = {userId: user.id, email: user.email, roles: [], ipAddress: '127.0.0.1'};

	const orders = await controller.getMine({}, auth);

	assert.deepEqual(calls, [[squareOrder.id, 'square-order', 3150]]);
	assert.equal(flushes, 1);
	assert.equal(legacyOrder.status, 'Pending');
	assert.equal(squareOrder.status, 'Paid');
	assert.equal('paymentMethod' in orders[0], false);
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

test('only authenticated admins can delete orders', async () => {
	const deletedIds = [];
	const controller = new OrderController({order: {deleteById: async id => deletedIds.push(id)}});
	const auth = {userId: 'admin', email: 'admin@example.com', roles: ['Admin'], ipAddress: '127.0.0.1'};
	for (const invalid of [undefined, {...auth, roles: []}, {...auth, userId: undefined}, {...auth, email: undefined}]) {
		await assert.rejects(controller.delete({id: 'order-1'}, invalid));
	}
	assert.deepEqual(deletedIds, []);
	assert.deepEqual(await controller.delete({id: 'order-1'}, auth), {success: true});
	assert.deepEqual(deletedIds, ['order-1']);
});

test('deleting an order removes its items and rejects missing orders', async () => {
	const user = {id: 'user', firstName: 'A', lastName: 'B', username: 'ab', email: 'a@example.com'};
	const order = new Order(user);
	const item = new OrderItem(order, {id: 'product', name: 'Map', description: 'Paper map', price: '20.00', imageUrl: null}, 2);
	order.items.getItems = () => [item];
	const removed = [];
	let flushes = 0;
	const em = {
		findOne: async (_entity, where) => (where.id === order.id ? order : null),
		remove: entity => removed.push(entity),
		flush: async () => flushes++,
	};
	const controller = new OrderController({order: new OrderRepository(em, Order)});
	const auth = {userId: 'admin', email: 'admin@example.com', roles: ['Admin'], ipAddress: '127.0.0.1'};

	assert.deepEqual(await controller.delete({id: order.id}, auth), {success: true});
	assert.deepEqual(removed, [order]);
	assert.deepEqual(order.items.getItems(), [item]);
	assert.equal(flushes, 1);
	await assert.rejects(controller.delete({id: 'missing'}, auth), /Order not found/);
	assert.deepEqual(removed, [order]);
	assert.equal(flushes, 1);
});
