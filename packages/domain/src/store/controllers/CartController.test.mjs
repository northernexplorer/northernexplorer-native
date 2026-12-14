import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CartController} from './CartController.ts';
import {Cart} from '../entities/Cart.ts';
import {CartItem} from '../entities/CartItem.ts';
import {Product} from '../entities/Product.ts';
import {LockMode} from '@mikro-orm/core';

const userId = 'c0a80101-0000-4000-8000-000000000001';
const otherUserId = 'c0a80101-0000-4000-8000-000000000003';
const productId = 'c0a80101-0000-4000-8000-000000000002';
const unavailableProductId = 'c0a80101-0000-4000-8000-000000000004';
const inStock = 'In Stock';
const unavailable = 'Unavailable';

function makeProduct(id, status = inStock, inventoryCount = 2) {
	const product = new Product({name: 'Product', description: '', price: '10', currencyCode: 'CAD', status, inventoryCount});
	product.id = id;
	return product;
}

function makeCart(id) {
	const cart = new Cart({user: {id}});
	const items = [];
	cart.items = {
		getItems: () => items,
		add: item => items.push(item),
		remove: item => items.splice(items.indexOf(item), 1),
	};
	return cart;
}

function createController({carts = [], products = []} = {}) {
	const entityManager = {
		persisted: [],
		lookups: [],
		persist(entity) {
			this.persisted.push(entity);
		},
		findOne: async (entity, where, options) => {
			entityManager.lookups.push({entity: entity.name, where, options});
			if (entity.name === 'Cart') return carts.find(cart => cart.user.id === where.user) ?? null;
			if (entity.name === 'Product') return products.find(product => product.id === where.id) ?? null;
			return null;
		},
		transactional: async callback => callback(entityManager),
		flush: async () => undefined,
	};
	const controller = new CartController({user: {getEntityManager: () => entityManager}});
	controller.testEntityManager = entityManager;
	return controller;
}

const auth = (id = userId) => ({userId: id, email: `${id}@example.com`, ipAddress: ''});

test('requires authentication to read or mutate a cart', async () => {
	const controller = createController({carts: [makeCart(userId)], products: [makeProduct(productId)]});

	await assert.rejects(controller.get({}, undefined), /logged in/);
	await assert.rejects(controller.add({productId}, undefined), /logged in/);
});

test('reads and updates only the authenticated user cart', async () => {
	const userCart = makeCart(userId);
	const otherCart = makeCart(otherUserId);
	const product = makeProduct(productId);
	const controller = createController({carts: [userCart, otherCart], products: [product]});

	const result = await controller.get({}, auth());
	assert.deepEqual(result, {userId, items: []});

	await controller.add({productId}, auth());
	assert.equal(userCart.items.getItems().length, 1);
	assert.equal(userCart.items.getItems()[0].quantity, 1);
	assert.equal(otherCart.items.getItems().length, 0);
});

test('adds products only while they are available and within stock limits', async () => {
	const cart = makeCart(userId);
	const availableProduct = makeProduct(productId, inStock, 2);
	const unavailableProduct = makeProduct(unavailableProductId, unavailable, 4);
	const controller = createController({carts: [cart], products: [availableProduct, unavailableProduct]});

	await controller.add({productId}, auth());
	await controller.add({productId}, auth());
	await assert.rejects(controller.add({productId}, auth()), /stock/);
	await assert.rejects(controller.add({productId: unavailableProductId}, auth()), /unavailable/);
	assert.equal(cart.items.getItems()[0].quantity, 2);
});

test('allows reductions and removal of unavailable products', async () => {
	const cart = makeCart(userId);
	const unavailableProduct = makeProduct(unavailableProductId, unavailable, 0);
	cart.items.add(new CartItem({cart, product: unavailableProduct, quantity: 2}));
	const controller = createController({carts: [cart], products: [unavailableProduct]});

	await controller.update({productId: unavailableProductId, quantity: 1}, auth());
	assert.equal(cart.items.getItems()[0].quantity, 1);
	await controller.remove({productId: unavailableProductId}, auth());
	assert.equal(cart.items.getItems().length, 0);
	await assert.rejects(controller.update({productId: unavailableProductId, quantity: 2}, auth()), /Cart item not found/);
});

test('rejects invalid quantities and unknown products', async () => {
	const cart = makeCart(userId);
	const controller = createController({carts: [cart], products: [makeProduct(productId)]});

	await assert.rejects(controller.update({productId, quantity: 0}, auth()), /positive integer/);
	await assert.rejects(controller.add({productId: 'not-a-uuid'}, auth()), /Invalid product/);
	await assert.rejects(controller.add({productId: unavailableProductId}, auth()), /Product not found/);
});

test('checkout snapshots items, decrements stock and clears only the purchaser cart', async () => {
	const cart = makeCart(userId);
	const otherCart = makeCart(otherUserId);
	const product = makeProduct(productId, inStock, 3);
	cart.items.add(new CartItem({cart, product, quantity: 2}));
	otherCart.items.add(new CartItem({cart: otherCart, product, quantity: 1}));
	const controller = createController({carts: [cart, otherCart], products: [product]});
	const result = await controller.checkout({}, auth());
	assert.match(result.id, /^[0-9a-f-]{36}$/);
	assert.equal(product.inventoryCount, 1);
	assert.equal(cart.items.getItems().length, 0);
	assert.equal(otherCart.items.getItems().length, 1);
	const order = controller.testEntityManager.persisted.find(entity => entity.id === result.id);
	assert.equal(order.user.id, userId);
	const item = controller.testEntityManager.persisted.find(entity => entity.order === order);
	assert.equal(item.productId, productId);
	assert.equal(item.name, 'Product');
	assert.equal(item.price, '10');
	assert.equal(item.currencyCode, 'CAD');
	assert.equal(item.quantity, 2);
	product.name = 'Changed';
	assert.equal(item.name, 'Product');
});

test('checkout rejects unauthenticated, empty, unavailable and insufficient carts without changes', async () => {
	const cart = makeCart(userId);
	const product = makeProduct(productId, unavailable, 1);
	const controller = createController({carts: [cart], products: [product]});
	await assert.rejects(controller.checkout({}, undefined), /logged in/);
	await assert.rejects(controller.checkout({}, auth()), /empty/i);
	cart.items.add(new CartItem({cart, product, quantity: 2}));
	await assert.rejects(controller.checkout({}, auth()), /unavailable/i);
	product.status = inStock;
	await assert.rejects(controller.checkout({}, auth()), /stock/i);
	assert.equal(product.inventoryCount, 1);
	assert.equal(cart.items.getItems().length, 1);
	assert.equal(controller.testEntityManager.persisted.length, 0);
});

test('checkout locks products in a stable order and validates all before mutating', async () => {
	const cart = makeCart(userId);
	const first = makeProduct(productId, inStock, 3);
	const second = makeProduct(unavailableProductId, unavailable, 3);
	cart.items.add(new CartItem({cart, product: second, quantity: 1}));
	cart.items.add(new CartItem({cart, product: first, quantity: 1}));
	const controller = createController({carts: [cart], products: [first, second]});
	await assert.rejects(controller.checkout({}, auth()), /unavailable/i);
	assert.equal(first.inventoryCount, 3);
	assert.equal(cart.items.getItems().length, 2);
	assert.equal(controller.testEntityManager.persisted.length, 0);
	const lookups = controller.testEntityManager.lookups;
	assert.equal(lookups[0].options.lockMode, LockMode.PESSIMISTIC_WRITE);
	assert.deepEqual(
		lookups.slice(1).map(lookup => lookup.where.id),
		[productId, unavailableProductId],
	);
	assert.ok(lookups.slice(1).every(lookup => lookup.options.lockMode === LockMode.PESSIMISTIC_WRITE));
});
