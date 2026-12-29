import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ProductController} from './ProductController.ts';
import {ProductRepository} from '../repositories/ProductRepository.ts';

const admin = {userId: 'admin', email: 'admin@example.com', roles: ['Admin'], ipAddress: '127.0.0.1'};
const payload = {
	name: ' Compass ',
	description: 'Trail compass',
	price: '19.90',
	imageUrl: null,
	status: 'In Stock',
	inventoryCount: 0,
	weight: 125.5,
};

function setup(existing) {
	const persisted = [];
	const removed = [];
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
			remove: entity => removed.push(entity),
		},
	});
	return {controller, persisted, removed, stats: () => ({flushes, lookups})};
}

test('admin creates and edits a product preserving decimal precision', async () => {
	const {controller, persisted, stats} = setup();
	const created = await controller.create(payload, admin);
	assert.deepEqual(created, {...payload, id: persisted[0].id});
	assert.equal(persisted[0].weight, 125.5);
	assert.equal(stats().flushes, 1);
	const edit = setup(persisted[0]);
	const changed = {
		...payload,
		name: 'Updated',
		price: '12345678901234567890.01',
		inventoryCount: 2147483647,
		weight: 0,
		imageUrl: 'https://example.com/image.png',
	};
	assert.deepEqual(await edit.controller.edit({id: created.id, ...changed}, admin), {id: created.id, ...changed});
	assert.equal(persisted[0].weight, 0);
	assert.equal(edit.stats().flushes, 1);
	assert.equal(edit.persisted.length, 0);
});

test('mutations reject unauthenticated and non-admin callers before accessing data', async () => {
	for (const auth of [undefined, {...admin, roles: []}, {...admin, userId: undefined}]) {
		const {controller, persisted, stats} = setup();
		await assert.rejects(controller.create(payload, auth));
		await assert.rejects(controller.edit({id: 'missing', ...payload}, auth));
		await assert.rejects(controller.delete({id: 'missing'}, auth));
		assert.deepEqual(stats(), {flushes: 0, lookups: 0});
		assert.equal(persisted.length, 0);
	}
});

test('edit rejects missing products without flushing', async () => {
	const {controller, stats} = setup();
	await assert.rejects(controller.edit({id: 'missing', ...payload}, admin), /not found/);
	assert.deepEqual(stats(), {flushes: 0, lookups: 1});
});

test('admin deletes an existing product and flushes once', async () => {
	const product = {...payload, id: 'product-1'};
	const {controller, removed, stats} = setup(product);

	assert.deepEqual(await controller.delete({id: product.id}, admin), {success: true});
	assert.deepEqual(removed, [product]);
	assert.deepEqual(stats(), {flushes: 1, lookups: 1});
});

test('delete rejects missing products without flushing', async () => {
	const {controller, stats} = setup();

	await assert.rejects(controller.delete({id: 'missing'}, admin), /not found/);
	assert.deepEqual(stats(), {flushes: 0, lookups: 1});
});

test('returns the public product listing from its repository', async () => {
	const products = [
		{
			id: 'product-1',
			name: 'Compass',
			description: 'Trail compass',
			price: '19.90',
			imageUrl: null,
			status: 'Coming Soon',
			inventoryCount: 0,
			weight: 42.25,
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

test('listing requests the persisted weight field', async () => {
	let fields;
	const repository = Object.create(ProductRepository.prototype);
	repository.find = async (_filter, options) => {
		fields = options.fields;
		return [{...payload, id: 'product-1'}];
	};
	const controller = new ProductController({product: repository});

	assert.equal((await controller.getAll())[0].weight, 125.5);
	assert.ok(fields.includes('weight'));
});
