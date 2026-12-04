import assert from 'node:assert/strict';
import test from 'node:test';
import * as types from '@northernexplorer/types';
import {buildSiteDifficultyFilter} from './siteDifficultyFilter.ts';

const {SiteDifficultyEnum} = types.default;

test('omits the difficulty condition when neither bound is provided', () => {
	assert.deepEqual(buildSiteDifficultyFilter(), {sql: '', params: []});
	assert.deepEqual(buildSiteDifficultyFilter(null, null), {sql: '', params: []});
});

test('includes both difficulty range endpoints and keeps unspecified difficulty values', () => {
	assert.deepEqual(buildSiteDifficultyFilter(3, 1), {
		sql: 'AND (h.difficulty IN (?, ?, ?) OR h.difficulty IS NULL)',
		params: [SiteDifficultyEnum.DEVELOPED_MEDIUM, SiteDifficultyEnum.DEVELOPED_HARD, SiteDifficultyEnum.DEVELOPED_MULTI_DAY],
	});
});

test('clamps bounds to the first and last supported difficulty levels', () => {
	assert.deepEqual(buildSiteDifficultyFilter(100, -5), {
		sql: 'AND (h.difficulty IN (?, ?, ?, ?, ?, ?, ?, ?) OR h.difficulty IS NULL)',
		params: [
			SiteDifficultyEnum.DEVELOPED_EASY,
			SiteDifficultyEnum.DEVELOPED_MEDIUM,
			SiteDifficultyEnum.DEVELOPED_HARD,
			SiteDifficultyEnum.DEVELOPED_MULTI_DAY,
			SiteDifficultyEnum.REMOTE_EASY,
			SiteDifficultyEnum.REMOTE_MEDIUM,
			SiteDifficultyEnum.REMOTE_HARD,
			SiteDifficultyEnum.REMOTE_MULTI_DAY,
		],
	});
});

test('matches no difficulty when the requested range is reversed', () => {
	assert.deepEqual(buildSiteDifficultyFilter(2, 4), {sql: 'AND 1=0', params: []});
	assert.deepEqual(buildSiteDifficultyFilter(-1), {sql: 'AND 1=0', params: []});
});
