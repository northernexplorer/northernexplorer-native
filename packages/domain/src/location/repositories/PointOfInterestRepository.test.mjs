import assert from 'node:assert/strict';
import test from 'node:test';
import * as types from '@northernexplorer/types';
import {PointOfInterestRepository} from './PointOfInterestRepository.ts';

const {EntranceCostEnum, ReviewRatingEnum, ReviewStatusEnum, SiteConditionEnum, SiteDifficultyEnum} = types.default;
const repository = Object.create(PointOfInterestRepository.prototype);

function createPointOfInterest(reviews) {
	return {
		reviews: {
			matching: async ({where}) => reviews.filter(review => review.status === where.status),
		},
		rating: ReviewRatingEnum.TERRIBLE,
		difficulty: SiteDifficultyEnum.REMOTE_HARD,
		entranceCost: EntranceCostEnum.TIER_50_PLUS,
		conditions: [SiteConditionEnum.BRIDGE_OUT],
	};
}

function createReview({rating, difficulty, entranceCost, conditions, status = ReviewStatusEnum.Approved}) {
	return {rating, difficulty, entranceCost, conditions, status};
}

test('calculates the average, most common review values, and thresholded conditions', async () => {
	const pointOfInterest = createPointOfInterest([
		createReview({
			rating: 5,
			difficulty: SiteDifficultyEnum.DEVELOPED_EASY,
			entranceCost: EntranceCostEnum.FREE,
			conditions: [SiteConditionEnum.ROUGH_ROAD, SiteConditionEnum.ROUGH_ROAD],
		}),
		createReview({
			rating: 4,
			difficulty: SiteDifficultyEnum.DEVELOPED_EASY,
			entranceCost: EntranceCostEnum.FREE,
			conditions: [SiteConditionEnum.ROUGH_ROAD, SiteConditionEnum.BRIDGE_OUT],
		}),
		createReview({rating: 3, difficulty: SiteDifficultyEnum.REMOTE_HARD, entranceCost: EntranceCostEnum.TIER_1_10, conditions: []}),
		createReview({rating: 4, difficulty: SiteDifficultyEnum.DEVELOPED_EASY, entranceCost: EntranceCostEnum.FREE, conditions: []}),
		createReview({rating: 5, difficulty: SiteDifficultyEnum.REMOTE_HARD, entranceCost: EntranceCostEnum.TIER_1_10, conditions: []}),
		createReview({rating: 2, difficulty: SiteDifficultyEnum.DEVELOPED_MEDIUM, entranceCost: EntranceCostEnum.FREE, conditions: []}),
		createReview({
			rating: 1,
			difficulty: SiteDifficultyEnum.REMOTE_MULTI_DAY,
			entranceCost: EntranceCostEnum.TIER_50_PLUS,
			conditions: [SiteConditionEnum.BRIDGE_OUT],
			status: ReviewStatusEnum.Pending,
		}),
	]);

	await repository.updateSystemGeneratedDetails(pointOfInterest);

	assert.equal(pointOfInterest.rating, ReviewRatingEnum.GOOD);
	assert.equal(pointOfInterest.difficulty, SiteDifficultyEnum.DEVELOPED_EASY);
	assert.equal(pointOfInterest.entranceCost, EntranceCostEnum.FREE);
	assert.deepEqual(pointOfInterest.conditions, [SiteConditionEnum.ROUGH_ROAD]);
	assert.ok(pointOfInterest.updatedAt instanceof Date);
});

test('clears calculated values when there are no approved reviews', async () => {
	const pointOfInterest = createPointOfInterest([
		createReview({
			rating: ReviewRatingEnum.EXCELLENT,
			difficulty: SiteDifficultyEnum.REMOTE_EASY,
			entranceCost: EntranceCostEnum.FREE,
			conditions: [SiteConditionEnum.ROUGH_ROAD],
			status: ReviewStatusEnum.Pending,
		}),
	]);

	await repository.updateSystemGeneratedDetails(pointOfInterest);

	assert.equal(pointOfInterest.rating, undefined);
	assert.equal(pointOfInterest.difficulty, undefined);
	assert.equal(pointOfInterest.entranceCost, undefined);
	assert.equal(pointOfInterest.conditions, undefined);
	assert.ok(pointOfInterest.updatedAt instanceof Date);
});

test('rounds approved review averages to the nearest half star', async () => {
	const pointOfInterest = createPointOfInterest([
		createReview({rating: 5, conditions: []}),
		createReview({rating: 4, conditions: []}),
		createReview({rating: 1, conditions: [], status: ReviewStatusEnum.Pending}),
	]);

	await repository.updateSystemGeneratedDetails(pointOfInterest);

	assert.equal(pointOfInterest.rating, 4.5);
});
