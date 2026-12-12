import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ProductController} from './ProductController.ts';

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
