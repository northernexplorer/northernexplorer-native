import assert from 'node:assert/strict';
import {test} from 'node:test';
import {OrderController} from './OrderController.ts';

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
