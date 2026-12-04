export const API_TRANSPORT_HEADER = 'x-api-transport';
export const API_TRANSPORT_VERSION = '1';
export const API_TRANSPORT_QUERY_PARAM = '__api_transport';

type ApiTransportEnvelope = {
	version: 1;
	data: unknown;
	dates: string[][];
};

type ApiTransportDecodeResult = {ok: true; data: unknown} | {ok: false};

const unsafePathSegments = new Set(['__proto__', 'prototype', 'constructor']);

export function encodeApiTransport(value: unknown): ApiTransportEnvelope {
	const datePaths: string[][] = [];
	const paths = new WeakMap<object, string[]>();
	let isRoot = true;
	const json = JSON.stringify(value, function (this: Record<string, unknown>, key, serializedValue: unknown) {
		const path = isRoot ? [] : [...(paths.get(this) ?? []), key];
		isRoot = false;
		const originalValue = this[key];

		if (originalValue instanceof Date && typeof serializedValue === 'string' && isCanonicalDate(serializedValue)) {
			if (!path.some(segment => unsafePathSegments.has(segment))) datePaths.push(path);
		}
		if (serializedValue !== null && typeof serializedValue === 'object') paths.set(serializedValue, path);

		return serializedValue;
	});

	return {
		version: 1,
		data: JSON.parse(json || 'null'),
		dates: datePaths,
	};
}

export function decodeApiTransport(value: unknown): ApiTransportDecodeResult {
	if (value === null || typeof value !== 'object' || Array.isArray(value)) return {ok: false};

	const envelope = value as Partial<ApiTransportEnvelope>;
	if (envelope.version !== 1 || !Array.isArray(envelope.dates) || !Object.prototype.hasOwnProperty.call(value, 'data')) {
		return {ok: false};
	}

	let data = envelope.data;
	for (const path of envelope.dates) {
		if (!Array.isArray(path) || path.some(segment => typeof segment !== 'string' || unsafePathSegments.has(segment))) continue;
		if (path.length === 0) {
			if (typeof data === 'string' && isCanonicalDate(data)) data = new Date(data);
			continue;
		}

		let parent: unknown = data;
		for (const segment of path.slice(0, -1)) {
			if (parent === null || typeof parent !== 'object' || !Object.prototype.hasOwnProperty.call(parent, segment)) {
				parent = undefined;
				break;
			}
			parent = (parent as Record<string, unknown>)[segment];
		}

		const finalSegment = path.at(-1);
		if (
			finalSegment === undefined ||
			unsafePathSegments.has(finalSegment) ||
			parent === null ||
			typeof parent !== 'object' ||
			!Object.prototype.hasOwnProperty.call(parent, finalSegment)
		) {
			continue;
		}

		const property = Object.getOwnPropertyDescriptor(parent, finalSegment);
		if (!property || !Object.prototype.hasOwnProperty.call(property, 'value')) continue;

		const dateValue = property.value;
		if (typeof dateValue === 'string' && isCanonicalDate(dateValue) && (property.configurable || property.writable)) {
			Object.defineProperty(parent, finalSegment, {...property, value: new Date(dateValue)});
		}
	}

	return {ok: true, data};
}

function isCanonicalDate(value: string): boolean {
	const date = new Date(value);
	return Number.isFinite(date.getTime()) && date.toISOString() === value;
}
