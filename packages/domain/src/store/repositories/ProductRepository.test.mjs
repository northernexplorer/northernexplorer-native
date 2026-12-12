import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ProductRepository} from './ProductRepository.ts';

test('lists products in a deterministic order without converting decimal prices', async () => {
	const repository = Object.create(ProductRepository.prototype);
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
	let findArguments;
	repository.find = async (...args) => {
		findArguments = args;
		return products;
	};

	const result = await repository.getAll();

	assert.deepEqual(result, products);
	assert.deepEqual(findArguments, [
		{},
		{
			fields: ['id', 'name', 'description', 'price', 'currencyCode', 'imageUrl', 'status', 'inventoryCount'],
			orderBy: {name: 'asc', id: 'asc'},
		},
	]);
	assert.equal(result[0].price, '19.90');
});

test('returns an empty catalog when no products exist', async () => {
	const repository = Object.create(ProductRepository.prototype);
	repository.find = async () => [];

	assert.deepEqual(await repository.getAll(), []);
});
