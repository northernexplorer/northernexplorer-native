import assert from 'node:assert/strict';
import {test} from 'node:test';
import types from '@northernexplorer/types';
import {UserController} from './UserController.ts';
import {PermissionService} from '../services/PermisionService.ts';

const {RolesEnum} = types;
const admin = {userId: 'admin', roles: [RolesEnum.Admin]};

function setup() {
	const getAllCalls = [];
	const countCalls = [];
	const countByRoleCalls = [];
	const controller = Object.create(UserController.prototype);
	controller.repos = {
		user: {
			getAll: async (...args) => {
				getAllCalls.push(args);
				return [];
			},
			count: async (...args) => {
				countCalls.push(args);
				return 12;
			},
			countByRole: async (...args) => {
				countByRoleCalls.push(args);
				return 3;
			},
		},
	};
	controller.permissionService = new PermissionService();

	return {controller, getAllCalls, countCalls, countByRoleCalls};
}

test('user listing forwards the selected role and pagination to the repository', async () => {
	const {controller, getAllCalls} = setup();

	await controller.getAll({limit: 20, offset: 20, role: RolesEnum.Admin}, admin);

	assert.deepEqual(getAllCalls, [[{limit: 20, offset: 20, role: RolesEnum.Admin}]]);
});

test('paginated user listing uses the selected role for its matching total count', async () => {
	const {controller, getAllCalls, countByRoleCalls, countCalls} = setup();

	const result = await controller.getAllPaginated({limit: 20, offset: 0, role: RolesEnum.FeaturePreview}, admin);

	assert.deepEqual(getAllCalls, [[{limit: 20, offset: 0, role: RolesEnum.FeaturePreview}]]);
	assert.deepEqual(countByRoleCalls, [[RolesEnum.FeaturePreview]]);
	assert.deepEqual(countCalls, []);
	assert.deepEqual(result, {items: [], totalCount: 3});
});

test('paginated user listing keeps unfiltered requests unfiltered', async () => {
	const {controller, getAllCalls, countByRoleCalls} = setup();

	await controller.getAllPaginated({limit: 20, offset: 0}, admin);

	assert.deepEqual(getAllCalls, [[{limit: 20, offset: 0, role: undefined}]]);
	assert.deepEqual(countByRoleCalls, [[undefined]]);
});

test('user listing rejects non-admin users before querying the repository', async () => {
	const {controller, getAllCalls} = setup();

	await assert.rejects(controller.getAllPaginated({role: RolesEnum.Admin}, {userId: 'user', roles: []}), /admin page/);
	assert.deepEqual(getAllCalls, []);
});
