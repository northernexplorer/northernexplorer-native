import assert from 'node:assert/strict';
import * as types from '@northernexplorer/types';
import {test} from 'node:test';
import {SubscriptionLevelController} from './SubscriptionLevelController.ts';

const {RolesEnum} = types.default;

const enabled = {id: 'enabled', name: 'Pathfinder', enabled: true, cost: 1};
const disabled = {id: 'disabled', name: 'Legacy', enabled: false, cost: 2};
const feature = {
	id: 'feature',
	label: 'Compass',
	subscriptionLevels: {getItems: () => [enabled, disabled]},
};

function setup() {
	const getAllCalls = [];
	const repos = {
		subscriptionLevel: {
			getAll: async (...args) => {
				getAllCalls.push(args);
				const includeDisabled = args[0] ?? false;
				return [enabled, disabled].filter(level => includeDisabled || level.enabled);
			},
		},
		subscriptionFeature: {getAll: async () => [feature]},
	};
	return {controller: new SubscriptionLevelController(repos), getAllCalls};
}

test('subscription level listing exposes all plans to admins and maps their features', async () => {
	const {controller, getAllCalls} = setup();
	const result = await controller.getSubscriptionLevels({}, {userId: 'admin', roles: [RolesEnum.Admin]});

	assert.deepEqual(getAllCalls, [[true]]);
	assert.deepEqual(
		result.map(level => level.id),
		['enabled', 'disabled'],
	);
	assert.deepEqual(result[1].features, [feature]);
});

test('subscription level listing only exposes enabled plans to non-admins and anonymous users', async () => {
	for (const auth of [{userId: 'user', roles: []}, undefined]) {
		const {controller, getAllCalls} = setup();
		const result = await controller.getSubscriptionLevels({}, auth);

		assert.deepEqual(getAllCalls, [[false]]);
		assert.deepEqual(
			result.map(level => level.id),
			['enabled'],
		);
	}
});
