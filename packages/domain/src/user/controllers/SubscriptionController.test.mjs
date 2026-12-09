import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import * as types from '@northernexplorer/types';
import {SubscriptionController} from './SubscriptionController.ts';

const {RolesEnum} = types.default;
const {configureDomainConfig} = createRequire(import.meta.url)('../../config.ts');
const secret = 'revenue-cat-test-code';
configureDomainConfig({
	WEATHER_API_KEY: undefined,
	ACCESS_SECRET: 'access-secret',
	REFRESH_SECRET: 'refresh-secret',
	EMAIL_API_KEY: undefined,
	EMAIL_FROM: 'test@example.test',
	ACTIVATION_SECRET: 'activation-secret',
	WEB_URL: 'https://example.test',
	REVENUE_CAT_ACCESS_CODE: secret,
	REQUIRED_ANDROID_VERSION: '1',
	REQUIRED_IOS_VERSION: '1',
	SPACES_DOCUMENT_ROOT: 'documents',
	SPACES_REGION: 'region',
	SPACES_BUCKET: 'bucket',
	SPACES_ACCESS_KEY: 'access-key',
	SPACES_SECRET_KEY: 'secret-key',
});

const core = {id: 'core', name: 'Core', enabled: true, cost: 0};
const paid = {id: 'paid', name: 'Pathfinder', enabled: true, cost: 1};
const disabled = {id: 'disabled', name: 'Disabled', enabled: false, cost: 1};
const expiry = new Date('2030-01-01T00:00:00.000Z');

function setup(level = paid, renewalDate = expiry) {
	const subscription = {id: 'subscription', subscriptionLevel: level, renewalDate, isManual: false};
	let flushes = 0;
	const repos = {
		user: {
			getByUsername: async () => ({subscription: {id: subscription.id}}),
			getEntityManager: () => ({
				flush: async () => {
					flushes += 1;
				},
			}),
		},
		subscription: {getById: async () => subscription},
		subscriptionLevel: {
			getById: async id => (id === core.id ? core : id === disabled.id ? disabled : paid),
			getByGoogleProductId: async id => (id === core.id ? core : paid),
			getFree: async () => core,
		},
	};
	return {controller: new SubscriptionController(repos), subscription, getFlushes: () => flushes};
}

function event(type, productId = paid.id) {
	return {secret, event: {type, app_user_id: 'user', product_id: productId, expiration_at_ms: expiry.getTime()}};
}

test('a RevenueCat product change to Core clears an existing expiry', async () => {
	const {controller, subscription, getFlushes} = setup();
	await controller.revenueCatUpgrade(event('PRODUCT_CHANGE', core.id));
	assert.equal(subscription.subscriptionLevel, core);
	assert.equal(subscription.renewalDate, null);
	assert.equal(subscription.isManual, false);
	assert.equal(getFlushes(), 1);
});

test('paid RevenueCat events retain their expiry and cancellation preserves access', async () => {
	const {controller, subscription} = setup(core, null);
	await controller.revenueCatUpgrade(event('INITIAL_PURCHASE'));
	assert.equal(subscription.subscriptionLevel, paid);
	assert.deepEqual(subscription.renewalDate, expiry);
	await controller.revenueCatUpgrade(event('CANCELLATION'));
	assert.equal(subscription.subscriptionLevel, paid);
	assert.deepEqual(subscription.renewalDate, expiry);
});

test('expiration returns the subscription to Core without an expiry', async () => {
	const {controller, subscription} = setup();
	await controller.revenueCatUpgrade(event('EXPIRATION'));
	assert.equal(subscription.subscriptionLevel, core);
	assert.equal(subscription.renewalDate, null);
});

test('administrators can assign Core to a subscription without an expiry', async () => {
	const {controller, subscription, getFlushes} = setup();
	await controller.setSubscriptionLevel({username: 'user', subscriptionLevelId: core.id}, {userId: 'admin', roles: [RolesEnum.Admin]});
	assert.equal(subscription.subscriptionLevel, core);
	assert.equal(subscription.renewalDate, null);
	assert.equal(subscription.isManual, true);
	assert.equal(getFlushes(), 1);
});

test('administrators can assign the current level to clear its expiry', async () => {
	const {controller, subscription, getFlushes} = setup();
	await controller.setSubscriptionLevel({username: 'user', subscriptionLevelId: paid.id}, {userId: 'admin', roles: [RolesEnum.Admin]});
	assert.equal(subscription.subscriptionLevel, paid);
	assert.equal(subscription.renewalDate, null);
	assert.equal(subscription.isManual, true);
	assert.equal(getFlushes(), 1);
});

test('non-admin users cannot manually assign a subscription level', async () => {
	const {controller, subscription, getFlushes} = setup();
	await assert.rejects(controller.setSubscriptionLevel({username: 'user', subscriptionLevelId: core.id}, {userId: 'user', roles: []}));
	assert.equal(subscription.subscriptionLevel, paid);
	assert.equal(subscription.renewalDate, expiry);
	assert.equal(subscription.isManual, false);
	assert.equal(getFlushes(), 0);
});

test('administrators can assign disabled subscription levels', async () => {
	const {controller, subscription, getFlushes} = setup();
	await controller.setSubscriptionLevel({username: 'user', subscriptionLevelId: disabled.id}, {userId: 'admin', roles: [RolesEnum.Admin]});
	assert.equal(subscription.subscriptionLevel, disabled);
	assert.equal(subscription.renewalDate, null);
	assert.equal(subscription.isManual, true);
	assert.equal(getFlushes(), 1);
});

test('non-admin users cannot assign disabled subscription levels', async () => {
	const {controller, subscription, getFlushes} = setup();
	await assert.rejects(controller.setSubscriptionLevel({username: 'user', subscriptionLevelId: disabled.id}, {userId: 'user', roles: []}));
	assert.equal(subscription.subscriptionLevel, paid);
	assert.equal(subscription.renewalDate, expiry);
	assert.equal(subscription.isManual, false);
	assert.equal(getFlushes(), 0);
});

test('RevenueCat lifecycle events do not change a manual assignment', async () => {
	const {controller, subscription, getFlushes} = setup();
	await controller.setSubscriptionLevel({username: 'user', subscriptionLevelId: paid.id}, {userId: 'admin', roles: [RolesEnum.Admin]});

	for (const type of ['RENEWAL', 'PRODUCT_CHANGE', 'UNCANCELLATION', 'EXPIRATION']) {
		await controller.revenueCatUpgrade(event(type, core.id));
		assert.equal(subscription.subscriptionLevel, paid);
		assert.equal(subscription.renewalDate, null);
		assert.equal(subscription.isManual, true);
	}
	assert.equal(getFlushes(), 1);
});

test('a new RevenueCat purchase replaces a manual assignment', async () => {
	const {controller, subscription, getFlushes} = setup();
	await controller.setSubscriptionLevel({username: 'user', subscriptionLevelId: core.id}, {userId: 'admin', roles: [RolesEnum.Admin]});
	await controller.revenueCatUpgrade(event('INITIAL_PURCHASE'));
	assert.equal(subscription.subscriptionLevel, paid);
	assert.deepEqual(subscription.renewalDate, expiry);
	assert.equal(subscription.isManual, false);
	assert.equal(getFlushes(), 2);
});
