import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ProductController} from './ProductController.ts';

const admin = {userId: 'admin', email: 'admin@example.com', roles: ['Admin'], ipAddress: '127.0.0.1'};
const payload = {
	name: ' Compass ',
	description: 'Trail compass',
	price: '19.90',
	currencyCode: 'CAD',
	imageUrl: null,
	status: 'In Stock',
	inventoryCount: 0,
};

function setup(existing) {
	const persisted = [];
	let flushes = 0;
	let lookups = 0;
	const em = {
		persist: entity => persisted.push(entity),
		flush: async () => {
			flushes++;
		},
	};
	const controller = new ProductController({
		user: {getEntityManager: () => em},
		product: {
			findOneOrFail: async ({id}) => {
				lookups++;
				if (!existing || id !== existing.id) throw new Error('not found');
				return existing;
			},
		},
	});
	return {controller, persisted, stats: () => ({flushes, lookups})};
}

test('admin creates and edits a product preserving decimal precision', async () => {
	const {controller, persisted, stats} = setup();
	const created = await controller.create(payload, admin);
	assert.deepEqual(created, {...payload, name: 'Compass', id: persisted[0].id});
	assert.equal(stats().flushes, 1);
	const edit = setup(persisted[0]);
	const changed = {
		...payload,
		name: 'Updated',
		price: '12345678901234567890.01',
		inventoryCount: 2147483647,
		imageUrl: 'https://example.com/image.png',
	};
	assert.deepEqual(await edit.controller.edit({id: created.id, ...changed}, admin), {id: created.id, ...changed});
	assert.equal(edit.stats().flushes, 1);
	assert.equal(edit.persisted.length, 0);
});

test('mutations reject unauthenticated and non-admin callers before accessing data', async () => {
	for (const auth of [undefined, {...admin, roles: []}, {...admin, userId: undefined}]) {
		const {controller, persisted, stats} = setup();
		await assert.rejects(controller.create(payload, auth));
		await assert.rejects(controller.edit({id: 'missing', ...payload}, auth));
		assert.deepEqual(stats(), {flushes: 0, lookups: 0});
		assert.equal(persisted.length, 0);
	}
});

test('mutations reject invalid fields before touching persistence', async () => {
	const invalid = [
		{name: '  '},
		{name: 1},
		{description: null},
		{price: '-1'},
		{price: '1e3'},
		{price: 'NaN'},
		{price: ''},
		{price: 5},
		{currencyCode: 'cad'},
		{currencyCode: 'CA'},
		{imageUrl: 3},
		{status: 'invalid'},
		{inventoryCount: -1},
		{inventoryCount: 1.5},
		{inventoryCount: 2147483648},
		{inventoryCount: Number.MAX_SAFE_INTEGER + 1},
		{inventoryCount: '1'},
	];
	for (const patch of invalid) {
		const {controller, persisted, stats} = setup();
		await assert.rejects(controller.create({...payload, ...patch}, admin), JSON.stringify(patch));
		await assert.rejects(controller.edit({id: 'id', ...payload, ...patch}, admin), JSON.stringify(patch));
		assert.deepEqual(stats(), {flushes: 0, lookups: 0});
		assert.equal(persisted.length, 0);
	}
});

test('edit rejects missing IDs and missing products without flushing', async () => {
	const {controller, stats} = setup();
	await assert.rejects(controller.edit({id: ' ', ...payload}, admin));
	await assert.rejects(controller.edit({id: 'missing', ...payload}, admin), /not found/);
	assert.deepEqual(stats(), {flushes: 0, lookups: 1});
});

test('returns the public product listing from its repository', async () => {
	const products = [
		{
			id: 'product-1',
			name: 'Compass',
			description: 'Trail compass',
			price: '19.90',
			currencyCode: 'CAD',
			imageUrl: null,
			status: 'Coming Soon',
			inventoryCount: 0,
		},
	];
	let calls = 0;
	const controller = new ProductController({
		product: {
			getAll: async () => {
				calls += 1;
				return products;
			},
		},
	});

	assert.deepEqual(await controller.getAll(), products);
	assert.equal(calls, 1);
});

test('returns an empty array for an empty catalog', async () => {
	const controller = new ProductController({product: {getAll: async () => []}});

	assert.deepEqual(await controller.getAll(), []);
});
