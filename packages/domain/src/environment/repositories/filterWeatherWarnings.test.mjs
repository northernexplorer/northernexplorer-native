import assert from 'node:assert/strict';
import {test} from 'node:test';
import {filterWeatherWarnings} from './filterWeatherWarnings.ts';

const now = Date.parse('2026-01-01T12:00:00.000Z');

function warning(overrides = {}) {
	return {
		event: 'Flood Warning',
		headline: 'Flood warning for the river valley',
		severity: 'Severe',
		areas: 'North; South',
		effective: '2026-02-01T12:00:00.000Z',
		expires: '2026-02-10T12:00:00.000Z',
		desc: 'Flooding is expected.',
		instruction: 'Monitor local updates.',
		...overrides,
	};
}

test('filters expired, boundary, and invalid expiry dates while retaining unexpired warnings', () => {
	const unexpired = warning({expires: '2026-01-01T12:00:00.001Z'});
	const noExpiry = warning({expires: undefined, areas: 'West'});
	const warnings = [
		warning({expires: '2026-01-01T11:59:59.999Z'}),
		warning({expires: '2026-01-01T12:00:00.000Z'}),
		warning({expires: 'not-a-date'}),
		unexpired,
		noExpiry,
	];

	assert.deepEqual(filterWeatherWarnings(warnings, now), [unexpired, noExpiry]);
});

test('filters silver alerts identified in warning text', () => {
	const regularWarning = warning();
	const silverAlert = warning({desc: 'Please help locate the person named in this SILVER ALERT.'});

	assert.deepEqual(filterWeatherWarnings([regularWarning, silverAlert], now), [regularWarning]);
});

test('merges duplicate warning descriptions and instructions without repeating paragraphs', () => {
	const first = warning({
		desc: 'A long initial report describes the river conditions.\n\nShared safety details.',
		instruction: 'Follow local emergency guidance.\n\nStay informed.',
	});
	const second = warning({
		desc: 'shared safety details.\n\nRoad closures are possible.',
		instruction: 'stay informed.\n\nAvoid flooded roads.',
	});

	const [merged] = filterWeatherWarnings([first, second], now);

	assert.equal(merged.desc, 'A long initial report describes the river conditions.\n\nShared safety details.\n\nRoad closures are possible.');
	assert.equal(merged.instruction, 'Follow local emergency guidance.\n\nStay informed.\n\nAvoid flooded roads.');
});

test('keeps the newest related-area warning and preserves warnings for unrelated areas', () => {
	const olderBroadWarning = warning({areas: 'North; South', effective: '2026-02-01T12:00:00.000Z'});
	const newerNarrowWarning = warning({areas: ' north ', effective: '2026-02-02T12:00:00.000Z'});
	const unrelatedWarning = warning({areas: 'East', effective: '2026-02-03T12:00:00.000Z'});

	assert.deepEqual(filterWeatherWarnings([olderBroadWarning, newerNarrowWarning, unrelatedWarning], now), [
		newerNarrowWarning,
		unrelatedWarning,
	]);
});
