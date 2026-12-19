import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DiscountCodeController} from './DiscountCodeController.ts';

const admin = {userId: 'admin', email: 'admin@example.com', roles: ['Admin'], ipAddress: '127.0.0.1'};
const payload = {code: 'SAVE10', kind: 'percentage', target: 'product', value: 10, limit: 10};

function setup() {
	const persisted = [];
	let flushes = 0;
	let lists = 0;
	const em = {
		persist: entity => persisted.push(entity),
		flush: async () => {
			flushes++;
		},
	};
	const controller = new DiscountCodeController({
		user: {getEntityManager: () => em},
		discountCode: {
			getAll: async () => {
				lists++;
				return persisted;
			},
		},
	});
	return {controller, persisted, stats: () => ({flushes, lists})};
}

test('admin creates and lists percentage and fixed discount codes', async () => {
	const {controller, persisted, stats} = setup();
	for (const input of [payload, {code: 'SHIP', kind: 'fixed', target: 'shipping', value: 12.5, limit: 1}, {...payload, code: 'ALL', value: 100}]) {
		const result = await controller.create(input, admin);
		assert.deepEqual({...result}, {...input, id: result.id, uses: 0, version: 1});
		assert.match(result.id, /^[0-9a-f-]{36}$/);
	}
	assert.deepEqual(await controller.getAll({}, admin), persisted);
	assert.deepEqual(stats(), {flushes: 3, lists: 1});
});

test('creation normalizes lowercase and mixed-case codes before persistence', async () => {
	const {controller, persisted} = setup();
	for (const code of ['save10', 'sAvE10']) {
		const result = await controller.create({...payload, code}, admin);
		assert.equal(result.code, 'SAVE10');
		assert.equal(persisted.at(-1).code, 'SAVE10');
	}
});

test('case variants collide at the unique constraint', async () => {
	const codes = new Set();
	let pending;
	const controller = new DiscountCodeController({
		user: {
			getEntityManager: () => ({
				persist: entity => {
					pending = entity;
				},
				flush: async () => {
					if (codes.has(pending.code)) throw new Error('unique constraint');
					codes.add(pending.code);
				},
			}),
		},
	});
	await controller.create({...payload, code: 'save10'}, admin);
	await assert.rejects(controller.create({...payload, code: 'SaVe10'}, admin), /unique constraint/);
});

test('both endpoints reject non-admin callers before accessing data', async () => {
	for (const auth of [undefined, {...admin, roles: []}, {...admin, userId: undefined}]) {
		const {controller, persisted, stats} = setup();
		await assert.rejects(controller.getAll({}, auth));
		await assert.rejects(controller.create(payload, auth));
		assert.deepEqual(stats(), {flushes: 0, lists: 0});
		assert.equal(persisted.length, 0);
	}
});

test('rejects invalid codes, kinds, targets and values before persisting', async () => {
	const {controller, persisted, stats} = setup();
	for (const input of [
		null,
		{...payload, code: ''},
		{...payload, code: '  '},
		{...payload, code: ' SAVE '},
		{...payload, code: 5},
		{...payload, kind: 'other'},
		{...payload, target: 'other'},
		...[0, -1, 101, NaN, Infinity, '10', null].map(value => ({...payload, value})),
		{...payload, kind: 'fixed', value: -1},
	]) {
		await assert.rejects(controller.create(input, admin));
	}
	assert.equal(persisted.length, 0);
	assert.deepEqual(stats(), {flushes: 0, lists: 0});
});

test('propagates persistence errors such as duplicate codes', async () => {
	const error = new Error('unique constraint');
	const controller = new DiscountCodeController({
		user: {
			getEntityManager: () => ({
				persist() {},
				flush: async () => {
					throw error;
				},
			}),
		},
	});
	await assert.rejects(controller.create(payload, admin), error);
});

test('requires a positive integer usage limit', async () => {
	const {controller} = setup();
	assert.equal((await controller.create({...payload, limit: 3}, admin)).limit, 3);
	const {limit: omitted, ...withoutLimit} = payload;
	void omitted;
	await assert.rejects(controller.create(withoutLimit, admin), /limit/i);
	for (const limit of [null, 0, -1, 1.5, '2', Infinity, 2147483648]) {
		await assert.rejects(controller.create({...payload, limit}, admin), /limit/i);
	}
});
