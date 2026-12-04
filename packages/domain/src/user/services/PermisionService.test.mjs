import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as types from '@northernexplorer/types';
import {PermissionService} from './PermisionService.ts';

const {RolesEnum} = types.default;
const service = new PermissionService();
const ownerId = 'user-1';
const otherId = 'user-2';
const ownerAuth = {userId: ownerId, email: 'owner@example.test', ipAddress: '127.0.0.1'};
const resourceChecks = [
	['canAccessProfile', auth => service.canAccessProfile({targetId: ownerId}, auth)],
	['canEdit', auth => service.canEdit({targetId: ownerId}, auth)],
	['canEditImage', auth => service.canEditImage({targetId: ownerId}, auth)],
];

test('allows owners to access and edit their own resources', () => {
	for (const [, check] of resourceChecks) {
		assert.deepEqual(check(ownerAuth), {targetId: ownerId});
	}

	assert.deepEqual(service.isLoggedIn(ownerAuth), {userId: ownerId});
});

test('allows administrators to access another user’s resources', () => {
	const adminAuth = {...ownerAuth, roles: [RolesEnum.Admin]};

	for (const [, check] of resourceChecks) {
		assert.deepEqual(check(adminAuth), {targetId: ownerId});
	}
});

test('requires a user id and email for profile and edit permissions', () => {
	for (const [, check] of resourceChecks) {
		assert.throws(() => check(undefined), /must be logged in/);
		assert.throws(() => check({...ownerAuth, email: undefined}), /must be logged in/);
	}

	assert.throws(() => service.isLoggedIn(undefined), /must be logged in/);
	assert.throws(() => service.isLoggedIn({...ownerAuth, userId: undefined}), /must be logged in/);
});

test('denies non-owners access to another user’s resources', () => {
	const otherUserAuth = {...ownerAuth, userId: otherId};

	for (const [, check] of resourceChecks) {
		assert.throws(() => check(otherUserAuth), /permission to view/);
	}
});

test('allows only authenticated administrators to access admin functionality', () => {
	const adminAuth = {...ownerAuth, roles: [RolesEnum.Admin]};
	const nonAdminAuth = {...ownerAuth, roles: []};

	assert.deepEqual(service.canAccessAdmin(adminAuth), {userId: ownerId});
	assert.throws(() => service.canAccessAdmin(undefined), /permission to access the admin page/);
	assert.throws(() => service.canAccessAdmin(nonAdminAuth), /permission to access the admin page/);
	assert.throws(() => service.canAccessAdmin({...ownerAuth, roles: undefined}), /permission to access the admin page/);
});
