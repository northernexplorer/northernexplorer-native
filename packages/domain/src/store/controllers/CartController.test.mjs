import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CartController} from './CartController.ts';
import {Cart} from '../entities/Cart.ts';
import {CartItem} from '../entities/CartItem.ts';
import {Product} from '../entities/Product.ts';
import {CartRepository} from '../repositories/CartRepository.ts';
import {ProductRepository} from '../repositories/ProductRepository.ts';
import {RateRepository} from '../../system/repositories/RateRepository.ts';
import {Rate} from '../../system/entities/Rate.ts';
import {DiscountCode} from '../entities/DiscountCode.ts';
import {DiscountCodeRepository} from '../repositories/DiscountCodeRepository.ts';

const userId = 'c0a80101-0000-4000-8000-000000000001';
const otherUserId = 'c0a80101-0000-4000-8000-000000000003';
const productId = 'c0a80101-0000-4000-8000-000000000002';
const unavailableProductId = 'c0a80101-0000-4000-8000-000000000004';
const inStock = 'In Stock';
const unavailable = 'Unavailable';
const checkoutParams = {
	shippingAddress: {fullName: 'Ada Lovelace', line1: '1 Main St', line2: '', city: 'Ottawa', region: 'ON', postalCode: 'K1A 0B1', country: 'CA'},
	paymentMethod: 'SQUARE',
};

const defaultSquareCheckout = {
	createPaymentLink: async orderId => ({
		paymentLinkId: 'square-link',
		squareOrderId: 'square-order',
		paymentUrl: `https://square.link/u/${orderId}`,
	}),
};

function makeProduct(id, status = inStock, inventoryCount = 2) {
	const product = new Product({name: 'Product', description: '', price: '10', status, inventoryCount, weight: 600});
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

function createController({
	carts = [],
	products = [],
	discounts = [],
	squareCheckout = defaultSquareCheckout,
	rates = [
		{type: 'GST', rate: 0.05, effectiveDate: new Date('2026-01-01')},
		{type: 'shipping', rate: 10, effectiveDate: new Date('2026-01-01')},
	],
} = {}) {
	const entityManager = {
		persisted: [],
		lookups: [],
		flushes: 0,
		persist(entity) {
			this.persisted.push(entity);
		},
		findOne: async (entity, where, options) => {
			entityManager.lookups.push({entity: entity.name, where, options});
			if (entity.name === 'Cart') return carts.find(cart => cart.user.id === where.user) ?? null;
			if (entity.name === 'Product') return products.find(product => product.id === where.id) ?? null;
			if (entity.name === 'DiscountCode') return discounts.find(discount => discount.code === where.code) ?? null;
			if (entity.name === 'Rate')
				return (
					rates
						.filter(rate => rate.type === where.type && rate.effectiveDate <= where.effectiveDate.$lte)
						.sort((a, b) => b.effectiveDate - a.effectiveDate)[0] ?? null
				);
			return null;
		},
		flush: async () => {
			entityManager.flushes++;
		},
	};
	const controller = new CartController(
		{
			cart: new CartRepository(entityManager, Cart),
			product: new ProductRepository(entityManager, Product),
			rate: new RateRepository(entityManager, Rate),
			discountCode: new DiscountCodeRepository(entityManager, DiscountCode),
		},
		squareCheckout,
	);
	controller.testEntityManager = entityManager;
	return controller;
}

const auth = (id = userId) => ({userId: id, email: `${id}@example.com`, ipAddress: ''});

test('usage limits are checked at application and checkout and count successful orders only', async () => {
	const cart = makeCart(userId);
	const product = makeProduct(productId, inStock, 3);
	cart.items.add(new CartItem({cart, product, quantity: 1}));
	const discount = new DiscountCode({code: 'LIMITED', kind: 'fixed', target: 'product', value: 1, limit: 1});
	const controller = createController({carts: [cart], products: [product], discounts: [discount]});
	await controller.applyDiscount({code: 'LIMITED'}, auth());
	assert.equal(discount.uses, 0);
	await controller.checkout(checkoutParams, auth());
	assert.equal(discount.uses, 1);
	await assert.rejects(controller.applyDiscount({code: 'LIMITED'}, auth()), /limit/i);
	cart.discountCode = discount;
	cart.items.add(new CartItem({cart, product, quantity: 1}));
	await assert.rejects(controller.checkout(checkoutParams, auth()), /limit/i);
	assert.equal(discount.uses, 1);
	assert.equal(cart.items.getItems().length, 1);
});

test('discounts are authenticated, validated, quoted and snapshotted at checkout', async () => {
	const cart = makeCart(userId);
	const product = makeProduct(productId);
	cart.items.add(new CartItem({cart, product, quantity: 1}));
	const discount = new DiscountCode({code: 'SAVE', kind: 'percentage', target: 'product', value: 50, limit: 10});
	const controller = createController({carts: [cart], products: [product], discounts: [discount]});
	await assert.rejects(controller.applyDiscount({code: 'SAVE'}, undefined), /logged in/);
	await assert.rejects(controller.removeDiscount({}, undefined), /logged in/);
	await assert.rejects(controller.applyDiscount({code: 'BAD'}, auth()), {
		message: 'We couldn’t find that discount code. Please check and try again.',
	});
	await controller.applyDiscount({code: '  sAvE  '}, auth());
	const quote = await controller.get({}, auth());
	assert.equal(quote.discountCode, 'SAVE');
	assert.equal(quote.pricing.discount, 5);
	assert.equal(quote.pricing.gst, 0.75);
	assert.equal(quote.pricing.total, 15.75);
	const {id} = await controller.checkout(checkoutParams, auth());
	const order = controller.testEntityManager.persisted.find(entity => entity.id === id);
	assert.equal(order.discountCode, 'SAVE');
	assert.equal(order.discountKind, 'percentage');
	assert.equal(order.discountTarget, 'product');
	assert.equal(order.discountValue, 50);
	assert.equal(order.pricing.discount, 5);
	assert.equal((await controller.get({}, auth())).discountCode, null);
});

test('fixed shipping discounts are capped and removable on an empty cart', async () => {
	const cart = makeCart(userId);
	const product = makeProduct(productId);
	const discount = new DiscountCode({code: 'SHIP', kind: 'fixed', target: 'shipping', value: 100, limit: 10});
	const controller = createController({carts: [cart], products: [product], discounts: [discount]});
	await controller.applyDiscount({code: 'SHIP'}, auth());
	assert.equal((await controller.get({}, auth())).pricing, null);
	await controller.add({productId}, auth());
	const quote = await controller.get({}, auth());
	assert.equal(quote.pricing.discount, 10);
	assert.equal(quote.pricing.total, 10.5);
	await controller.removeDiscount({}, auth());
	assert.equal((await controller.get({}, auth())).pricing.discount, 0);
});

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
	assert.deepEqual(result, {userId, items: [], discountCode: null, pricing: null});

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

test('cart updates flush without locking and only check stock when required', async () => {
	const cart = makeCart(userId);
	const product = makeProduct(productId, inStock, 3);
	const controller = createController({carts: [cart], products: [product]});
	await controller.add({productId}, auth());
	await controller.update({productId, quantity: 2}, auth());
	await controller.update({productId, quantity: 1}, auth());
	await controller.remove({productId}, auth());
	const {flushes, lookups} = controller.testEntityManager;
	assert.equal(flushes, 4);
	assert.equal(lookups.filter(lookup => lookup.entity === 'Cart').length, 4);
	assert.equal(lookups.filter(lookup => lookup.entity === 'Product').length, 2);
	assert.ok(lookups.every(lookup => !lookup.options?.lockMode));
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
	const params = structuredClone(checkoutParams);
	const result = await controller.checkout(params, auth());
	assert.equal(controller.testEntityManager.flushes, 1);
	assert.ok(controller.testEntityManager.lookups.every(lookup => !lookup.options?.lockMode));
	assert.match(result.id, /^[0-9a-f-]{36}$/);
	assert.equal(product.inventoryCount, 1);
	assert.equal(cart.items.getItems().length, 0);
	assert.equal(otherCart.items.getItems().length, 1);
	const order = controller.testEntityManager.persisted.find(entity => entity.id === result.id);
	assert.equal(order.user.id, userId);
	assert.equal(order.status, 'Pending');
	assert.deepEqual(order.shippingAddress, checkoutParams.shippingAddress);
	assert.equal(order.paymentMethod, 'SQUARE');
	assert.deepEqual(order.pricing, {
		subtotal: 20,
		shipping: 20,
		discount: 0,
		gst: 2,
		total: 42,
		totalWeightGrams: 1200,
		shippingRate: 10,
		gstRate: 0.05,
	});
	assert.deepEqual(
		[order.subtotal, order.shipping, order.gst, order.total, order.totalWeightGrams, order.shippingRate, order.gstRate],
		[20, 20, 2, 42, 1200, 10, 0.05],
	);
	params.shippingAddress.line1 = 'Changed';
	assert.equal(order.shippingAddress.line1, '1 Main St');
	const item = controller.testEntityManager.persisted.find(entity => entity.order === order);
	assert.equal(item.productId, productId);
	assert.equal(item.name, 'Product');
	assert.equal(item.price, '10');
	assert.equal(item.quantity, 2);
	product.name = 'Changed';
	assert.equal(item.name, 'Product');
});

test('Square checkout creates a pending order with a resumable payment link', async () => {
	const cart = makeCart(userId);
	const product = makeProduct(productId, inStock, 3);
	cart.items.add(new CartItem({cart, product, quantity: 1}));
	let createdLink;
	const controller = createController({
		carts: [cart],
		products: [product],
		squareCheckout: {
			createPaymentLink: async (orderId, amountCents) => {
				createdLink = {orderId, amountCents};
				return {paymentLinkId: 'square-link', squareOrderId: 'square-order', paymentUrl: 'https://square.link/u/example'};
			},
		},
	});
	const result = await controller.checkout({...checkoutParams, paymentMethod: 'SQUARE'}, auth());
	const order = controller.testEntityManager.persisted.find(entity => entity.id === result.id);
	assert.deepEqual(createdLink, {orderId: result.id, amountCents: 2100});
	assert.equal(result.paymentUrl, 'https://square.link/u/example');
	assert.equal(order.status, 'Pending');
	assert.equal(order.paymentMethod, 'SQUARE');
	assert.equal(order.squareOrderId, 'square-order');
	assert.equal(order.squarePaymentLinkId, 'square-link');
	assert.equal(order.paymentUrl, 'https://square.link/u/example');
	assert.equal(product.inventoryCount, 2);
	assert.equal(cart.items.getItems().length, 0);
});

test('Square link failure leaves the cart, discount and inventory unchanged', async () => {
	const cart = makeCart(userId);
	const product = makeProduct(productId, inStock, 3);
	const discount = new DiscountCode({code: 'SAVE', kind: 'fixed', target: 'product', value: 1, limit: 10});
	cart.discountCode = discount;
	cart.items.add(new CartItem({cart, product, quantity: 1}));
	const controller = createController({
		carts: [cart],
		products: [product],
		squareCheckout: {createPaymentLink: async () => Promise.reject(new Error('Square unavailable'))},
	});
	await assert.rejects(controller.checkout({...checkoutParams, paymentMethod: 'SQUARE'}, auth()), /Square unavailable/);
	assert.equal(controller.testEntityManager.persisted.length, 0);
	assert.equal(controller.testEntityManager.flushes, 0);
	assert.equal(product.inventoryCount, 3);
	assert.equal(cart.items.getItems().length, 1);
	assert.equal(cart.discountCode, discount);
	assert.equal(discount.uses, 0);
});

test('rejects e-transfer checkout at controller and repository without changing cart state', async () => {
	const cart = makeCart(userId);
	const product = makeProduct(productId);
	const discount = new DiscountCode({code: 'SAVE', kind: 'fixed', target: 'product', value: 1, limit: 10});
	cart.discountCode = discount;
	cart.items.add(new CartItem({cart, product, quantity: 1}));
	const controller = createController({carts: [cart], products: [product]});
	const eTransferParams = {...checkoutParams, paymentMethod: 'E_TRANSFER'};

	await assert.rejects(controller.checkout(eTransferParams, auth()), /Invalid payment method/);
	await assert.rejects(
		controller.repos.cart.checkout(userId, controller.repos.product, controller.repos.rate, eTransferParams),
		/Invalid payment method/,
	);
	assert.equal(controller.testEntityManager.persisted.length, 0);
	assert.equal(controller.testEntityManager.flushes, 0);
	assert.equal(product.inventoryCount, 2);
	assert.equal(cart.items.getItems().length, 1);
	assert.equal(cart.discountCode, discount);
	assert.equal(discount.uses, 0);
});

test('cart pricing uses latest effective rates and rounds totals', async () => {
	const cart = makeCart(userId);
	const product = makeProduct(productId);
	product.price = '10.05';
	cart.items.add(new CartItem({cart, product, quantity: 2}));
	const rates = [
		{type: 'GST', rate: 0.05, effectiveDate: new Date('2020-01-01')},
		{type: 'shipping', rate: 1, effectiveDate: new Date('2019-01-01')},
		{type: 'shipping', rate: 2.25, effectiveDate: new Date('2020-01-01')},
		{type: 'shipping', rate: 999, effectiveDate: new Date('2999-01-01')},
	];
	const controller = createController({carts: [cart], products: [product], rates});
	assert.deepEqual((await controller.get({}, auth())).pricing, {
		subtotal: 20.1,
		shipping: 4.5,
		discount: 0,
		gst: 1.23,
		total: 25.83,
		totalWeightGrams: 1200,
		shippingRate: 2.25,
		gstRate: 0.05,
	});
	rates.push({type: 'shipping', rate: 3, effectiveDate: new Date('2021-01-01')});
	const result = await controller.checkout(checkoutParams, auth());
	const order = controller.testEntityManager.persisted.find(entity => entity.id === result.id);
	assert.deepEqual(order.pricing, {
		subtotal: 20.1,
		shipping: 6,
		discount: 0,
		gst: 1.31,
		total: 27.41,
		totalWeightGrams: 1200,
		shippingRate: 3,
		gstRate: 0.05,
	});
});

test('unavailable pricing leaves cart accessible while checkout rejects without changes', async () => {
	const cart = makeCart(userId);
	const product = makeProduct(productId);
	cart.items.add(new CartItem({cart, product, quantity: 2}));
	const missing = createController({carts: [cart], products: [product], rates: []});
	assert.deepEqual(await missing.get({}, auth()), {userId, items: [{productId, quantity: 2}], discountCode: null, pricing: null});
	await assert.rejects(missing.checkout(checkoutParams, auth()), /rate/i);
	const invalidRate = createController({
		carts: [cart],
		products: [product],
		rates: [
			{type: 'GST', rate: 0.05, effectiveDate: new Date('2020-01-01')},
			{type: 'shipping', rate: -1, effectiveDate: new Date('2020-01-01')},
		],
	});
	assert.equal((await invalidRate.get({}, auth())).pricing, null);
	await assert.rejects(invalidRate.checkout(checkoutParams, auth()), /rate/i);
	product.weight = 0;
	const invalid = createController({carts: [cart], products: [product]});
	assert.equal((await invalid.get({}, auth())).pricing, null);
	await assert.rejects(invalid.checkout(checkoutParams, auth()), /weight/i);
	assert.equal(invalid.testEntityManager.persisted.length, 0);
	assert.equal(product.inventoryCount, 2);
	assert.equal(cart.items.getItems().length, 1);
	await invalid.update({productId, quantity: 1}, auth());
	await invalid.remove({productId}, auth());
	assert.deepEqual(await invalid.get({}, auth()), {userId, items: [], discountCode: null, pricing: null});
});

test('removed products leave cart accessible and removable but cannot be checked out', async () => {
	const cart = makeCart(userId);
	const product = makeProduct(productId);
	cart.items.add(new CartItem({cart, product, quantity: 2}));
	const controller = createController({carts: [cart]});
	assert.deepEqual(await controller.get({}, auth()), {userId, items: [{productId, quantity: 2}], discountCode: null, pricing: null});
	await assert.rejects(controller.checkout(checkoutParams, auth()), /unavailable/i);
	await controller.update({productId, quantity: 1}, auth());
	await controller.remove({productId}, auth());
	assert.deepEqual(await controller.get({}, auth()), {userId, items: [], discountCode: null, pricing: null});
});

test('cart read propagates product and rate infrastructure errors', async () => {
	const cart = makeCart(userId);
	const product = makeProduct(productId);
	cart.items.add(new CartItem({cart, product, quantity: 1}));
	for (const failingEntity of ['Product', 'Rate']) {
		const controller = createController({carts: [cart], products: [product]});
		const findOne = controller.testEntityManager.findOne;
		const failure = new Error('database unavailable');
		controller.testEntityManager.findOne = (entity, ...args) => {
			if (entity.name === failingEntity) throw failure;
			return findOne(entity, ...args);
		};
		await assert.rejects(controller.get({}, auth()), error => error === failure);
	}
});

test('checkout rejects unauthenticated, empty, unavailable and insufficient carts without changes', async () => {
	const cart = makeCart(userId);
	const product = makeProduct(productId, unavailable, 1);
	const controller = createController({carts: [cart], products: [product]});
	await assert.rejects(controller.checkout(checkoutParams, undefined), /logged in/);
	await assert.rejects(controller.checkout(checkoutParams, auth()), /empty/i);
	cart.items.add(new CartItem({cart, product, quantity: 2}));
	await assert.rejects(controller.checkout(checkoutParams, auth()), /unavailable/i);
	product.status = inStock;
	await assert.rejects(controller.checkout(checkoutParams, auth()), /stock/i);
	assert.equal(product.inventoryCount, 1);
	assert.equal(cart.items.getItems().length, 1);
	assert.equal(controller.testEntityManager.persisted.length, 0);
});

test('checkout validates all products before mutating', async () => {
	const cart = makeCart(userId);
	const first = makeProduct(productId, inStock, 3);
	const second = makeProduct(unavailableProductId, unavailable, 3);
	cart.items.add(new CartItem({cart, product: first, quantity: 1}));
	cart.items.add(new CartItem({cart, product: second, quantity: 1}));
	const controller = createController({carts: [cart], products: [first, second]});
	await assert.rejects(controller.checkout(checkoutParams, auth()), /unavailable/i);
	assert.equal(first.inventoryCount, 3);
	assert.equal(cart.items.getItems().length, 2);
	assert.equal(controller.testEntityManager.persisted.length, 0);
});

test('checkout rejects non-Canadian addresses and ZIP codes before changing the cart', async () => {
	const cart = makeCart(userId);
	const product = makeProduct(productId);
	cart.items.add(new CartItem({cart, product, quantity: 1}));
	const controller = createController({carts: [cart], products: [product]});
	for (const address of [
		{...checkoutParams.shippingAddress, country: 'US'},
		{...checkoutParams.shippingAddress, postalCode: '90210'},
	]) {
		await assert.rejects(controller.checkout({...checkoutParams, shippingAddress: address}, auth()), /Canada|postal code/);
	}
	assert.equal(cart.items.getItems().length, 1);
	assert.equal(product.inventoryCount, 2);
	assert.equal(controller.testEntityManager.persisted.length, 0);
});
