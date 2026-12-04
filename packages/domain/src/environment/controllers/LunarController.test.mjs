import assert from 'node:assert/strict';
import test from 'node:test';
import {LunarController} from './LunarController.ts';

const referenceTime = Date.UTC(2000, 0, 6, 18, 14);

function getDataAt(timestamp) {
	const originalNow = Date.now;
	Date.now = () => timestamp;

	try {
		return new LunarController({}).getData();
	} finally {
		Date.now = originalNow;
	}
}

test('reports a new moon at its reference date and wraps dates before it', () => {
	assert.deepEqual(getDataAt(referenceTime), {
		phase_fraction: 0,
		moon_age_days: 0,
		illumination_percentage: 0,
		phase_name: 'New Moon',
		is_waxing: true,
	});

	assert.deepEqual(getDataAt(Date.UTC(2000, 0, 5, 18, 14)), {
		phase_fraction: 0.9661,
		moon_age_days: 28.53,
		illumination_percentage: 6.8,
		phase_name: 'New Moon',
		is_waxing: false,
	});
});

test('rounds phase, age, and illumination values for a full moon', () => {
	assert.deepEqual(getDataAt(Date.UTC(2000, 0, 20, 18, 14)), {
		phase_fraction: 0.4741,
		moon_age_days: 14,
		illumination_percentage: 94.8,
		phase_name: 'Full Moon',
		is_waxing: true,
	});
});

test('changes phase name at the First Quarter threshold', () => {
	assert.equal(getDataAt(Date.UTC(2000, 0, 13, 3, 20, 12)).phase_name, 'Waxing Crescent');
	assert.equal(getDataAt(Date.UTC(2000, 0, 13, 3, 22, 12)).phase_name, 'First Quarter');
});
