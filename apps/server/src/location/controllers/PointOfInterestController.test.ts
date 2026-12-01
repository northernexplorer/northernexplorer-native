import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Repositories} from '../../core/repositories';
import {PointOfInterestListItem} from '../entities/PointOfInterestListItem';
import {PointOfInterestList} from '../entities/PointOfInterestList';
import {PointOfInterestController} from './PointOfInterestController';

const auth = {userId: 'owner-id', email: 'owner@example.com', ipAddress: ''};

function createController(repositories: Record<string, unknown>) {
	return new PointOfInterestController(repositories as unknown as Repositories);
}

test('creates a trimmed custom list owned by the authenticated user', async () => {
	const user = {id: auth.userId};
	const persisted: unknown[] = [];
	const repositories = {
		user: {
			getById: () => Promise.resolve(user),
			getEntityManager: () => ({persist: (entity: unknown) => persisted.push(entity), flush: () => Promise.resolve()}),
		},
		pointOfInterestList: {
			findByUserId: () => Promise.resolve([]),
		},
	};

	const response = await createController(repositories).createPointOfInterestList({name: '  Weekend trip  '}, auth);

	assert.deepEqual(response, {id: (persisted[0] as PointOfInterestList).id, name: 'Weekend trip', isDefault: false});
	assert.equal((persisted[0] as PointOfInterestList).user, user);
});

test('rejects blank and overlong list names', async () => {
	const controller = createController({});

	await assert.rejects(controller.createPointOfInterestList({name: '  '}, auth), /List name is required/);
	await assert.rejects(controller.createPointOfInterestList({name: 'x'.repeat(101)}, auth), /cannot exceed 100 characters/);
});

test('does not expose another user’s list when adding a destination', async () => {
	const repositories = {
		user: {getById: () => Promise.resolve({id: auth.userId})},
		pointOfInterestList: {findOwnedById: () => Promise.resolve(null)},
		pointOfInterest: {getById: () => Promise.resolve({id: 'poi-id'})},
	};

	await assert.rejects(
		createController(repositories).createPointOfInterestFavorite({id: 'poi-id', listId: 'other-users-list'}, auth),
		/List not found/,
	);
});

test('adding the same destination to a list is idempotent', async () => {
	const user = {id: auth.userId};
	const list = new PointOfInterestList({name: 'Weekend trip', isDefault: false, user: user as never});
	const pointOfInterest = {id: 'poi-id'};
	const persisted: unknown[] = [];
	let existingFavorite: PointOfInterestListItem | null = null;
	const repositories = {
		user: {
			getById: () => Promise.resolve(user),
			getEntityManager: () => ({
				persist: (entity: unknown) => {
					persisted.push(entity);
					if (entity instanceof PointOfInterestListItem) existingFavorite = entity;
				},
				flush: () => Promise.resolve(),
			}),
		},
		pointOfInterestList: {findOwnedById: () => Promise.resolve(list)},
		pointOfInterest: {getById: () => Promise.resolve(pointOfInterest)},
		pointOfInterestListItem: {
			findItemByPointOfInterestAndList: () => Promise.resolve(existingFavorite),
		},
	};
	const controller = createController(repositories);

	assert.deepEqual(await controller.createPointOfInterestFavorite({id: pointOfInterest.id, listId: list.id}, auth), {success: true});
	assert.deepEqual(await controller.createPointOfInterestFavorite({id: pointOfInterest.id, listId: list.id}, auth), {success: true});
	assert.equal(persisted.length, 1);
	assert.equal((persisted[0] as PointOfInterestListItem).list, list);
});

test('the Favorites star only checks membership in the user’s default list', async () => {
	const defaultList = {id: 'favorites-id', name: 'Favorites', isDefault: true};
	let searchedListId: string | undefined;
	const repositories = {
		pointOfInterestList: {
			findDefaultByUserId: () => Promise.resolve(defaultList),
		},
		pointOfInterestListItem: {
			findItemByPointOfInterestAndList: (_pointOfInterestId: string, listId: string) => {
				searchedListId = listId;
				return Promise.resolve({});
			},
		},
	};

	assert.deepEqual(await createController(repositories).isPointOfInterestFavorite({id: 'poi-id'}, auth), {Favorited: true});
	assert.equal(searchedListId, defaultList.id);
});
