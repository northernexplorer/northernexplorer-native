import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Product} from './Product.ts';

test('defaults product status to Coming Soon and inventory to zero', () => {
	const product = new Product({name: 'Mug', description: 'Coffee mug', price: '12.00', currencyCode: 'CAD'});

	assert.equal(product.status, 'Coming Soon');
	assert.equal(product.inventoryCount, 0);
});

test('preserves an explicitly supplied status and inventory count', () => {
	const product = new Product({
		name: 'Mug',
		description: 'Coffee mug',
		price: '12.00',
		currencyCode: 'CAD',
		status: 'In Stock',
		inventoryCount: 7,
	});

	assert.equal(product.status, 'In Stock');
	assert.equal(product.inventoryCount, 7);
});
