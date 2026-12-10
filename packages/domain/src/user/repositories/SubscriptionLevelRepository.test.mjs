import assert from 'node:assert/strict';
import {test} from 'node:test';
import {SubscriptionLevelRepository} from './SubscriptionLevelRepository.ts';

function setup() {
	const calls = [];
	const repository = Object.create(SubscriptionLevelRepository.prototype);
	repository.find = async (...args) => {
		calls.push(args);
		return [];
	};
	return {repository, calls};
}

test('getAll filters to enabled levels by default and orders by cost', async () => {
	const {repository, calls} = setup();
	await repository.getAll();

	assert.deepEqual(calls, [[{enabled: true}, {orderBy: {cost: 'asc'}}]]);
});

test('getAll can include disabled levels while preserving cost ordering', async () => {
	const {repository, calls} = setup();
	await repository.getAll(true);

	assert.deepEqual(calls, [[{}, {orderBy: {cost: 'asc'}}]]);
});
