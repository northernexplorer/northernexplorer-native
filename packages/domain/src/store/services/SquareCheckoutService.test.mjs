import assert from 'node:assert/strict';
import {test} from 'node:test';
import {SquareCheckoutService} from './SquareCheckoutService.ts';

const localOrderId = 'c0a80101-0000-4000-8000-000000000001';
const squareOrderId = 'square-order';
const config = {
	WEB_URL: 'https://northernexplorer.org',
	SQUARE_ACCESS_TOKEN: 'square-token',
	SQUARE_LOCATION_ID: 'square-location',
	SQUARE_ENVIRONMENT: 'sandbox',
};

function jsonResponse(body, status = 200) {
	return new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}});
}

function createService(respond) {
	const calls = [];
	const service = new SquareCheckoutService(config, async (url, init) => {
		calls.push({url: String(url), init});
		return respond(String(url), init, calls.length);
	});
	return {service, calls};
}

test('creates a Square-hosted link for the server total and local order reference', async () => {
	const {service, calls} = createService(async () =>
		jsonResponse({payment_link: {id: 'payment-link', order_id: squareOrderId, url: 'https://square.link/u/example'}}),
	);
	const result = await service.createPaymentLink(localOrderId, 4200);
	assert.deepEqual(result, {
		paymentLinkId: 'payment-link',
		squareOrderId,
		paymentUrl: 'https://square.link/u/example',
	});
	assert.equal(calls[0].url, 'https://connect.squareupsandbox.com/v2/online-checkout/payment-links');
	assert.equal(calls[0].init.headers.Authorization, 'Bearer square-token');
	const body = JSON.parse(calls[0].init.body);
	assert.equal(body.idempotency_key, localOrderId);
	assert.equal(body.order.reference_id, localOrderId);
	assert.equal(body.order.location_id, 'square-location');
	assert.deepEqual(body.order.line_items[0].base_price_money, {amount: 4200, currency: 'CAD'});
	assert.equal(body.checkout_options.redirect_url, 'https://northernexplorer.org/store');
});

test('rejects missing Square configuration and failed link creation', async () => {
	const unconfigured = new SquareCheckoutService({WEB_URL: config.WEB_URL}, async () => {
		throw new Error('fetch should not be called');
	});
	await assert.rejects(unconfigured.createPaymentLink(localOrderId, 4200), /not configured/);

	const {service} = createService(async () => jsonResponse({errors: [{code: 'UNAUTHORIZED', detail: 'Sensitive request information'}]}, 401));
	await assert.rejects(service.createPaymentLink(localOrderId, 4200), error => {
		assert.match(error.message, /status 401/);
		assert.match(error.message, /UNAUTHORIZED/);
		assert.doesNotMatch(error.message, /Sensitive request information|square-token/);
		return true;
	});
	await assert.rejects(service.createPaymentLink(localOrderId, 0), /positive total/);
});

test('confirms only completed payments matching the Square order, total and CAD currency', async () => {
	const {service, calls} = createService(async (url, _init, callNumber) => {
		if (url.endsWith(`/v2/orders/${squareOrderId}`)) {
			return jsonResponse({
				order: {
					id: squareOrderId,
					location_id: 'square-location',
					reference_id: localOrderId,
					total_money: {amount: 4200, currency: 'CAD'},
					tenders: [{payment_id: 'payment-id'}],
				},
			});
		}
		assert.equal(callNumber, 2);
		return jsonResponse({
			payment: {
				id: 'payment-id',
				order_id: squareOrderId,
				status: 'COMPLETED',
				total_money: {amount: 4200, currency: 'CAD'},
			},
		});
	});
	assert.equal(await service.isPaymentComplete(localOrderId, squareOrderId, 4200), true);
	assert.equal(calls.length, 2);
});

test('keeps orders pending for unpaid, mismatched amount, currency or reference', async () => {
	for (const order of [
		{reference_id: localOrderId, total_money: {amount: 4200, currency: 'CAD'}, tenders: []},
		{reference_id: localOrderId, total_money: {amount: 4199, currency: 'CAD'}, tenders: [{payment_id: 'payment-id'}]},
		{reference_id: 'different-order', total_money: {amount: 4200, currency: 'CAD'}, tenders: [{payment_id: 'payment-id'}]},
		{reference_id: localOrderId, total_money: {amount: 4200, currency: 'USD'}, tenders: [{payment_id: 'payment-id'}]},
	]) {
		const {service} = createService(async url => {
			if (url.endsWith(`/v2/orders/${squareOrderId}`))
				return jsonResponse({order: {id: squareOrderId, location_id: 'square-location', ...order}});
			return jsonResponse({
				payment: {id: 'payment-id', order_id: squareOrderId, status: 'APPROVED', total_money: {amount: 4200, currency: 'CAD'}},
			});
		});
		assert.equal(await service.isPaymentComplete(localOrderId, squareOrderId, 4200), false);
	}

	const {service} = createService(async url => {
		if (url.endsWith(`/v2/orders/${squareOrderId}`)) {
			return jsonResponse({
				order: {
					id: squareOrderId,
					location_id: 'square-location',
					reference_id: localOrderId,
					total_money: {amount: 4200, currency: 'CAD'},
					tenders: [{payment_id: 'payment-id'}],
				},
			});
		}
		return jsonResponse({
			payment: {id: 'payment-id', order_id: squareOrderId, status: 'COMPLETED', total_money: {amount: 4200, currency: 'USD'}},
		});
	});
	assert.equal(await service.isPaymentComplete(localOrderId, squareOrderId, 4200), false);

	const mismatchedAmount = createService(async url => {
		if (url.endsWith(`/v2/orders/${squareOrderId}`)) {
			return jsonResponse({
				order: {
					id: squareOrderId,
					location_id: 'square-location',
					reference_id: localOrderId,
					total_money: {amount: 4200, currency: 'CAD'},
					tenders: [{payment_id: 'payment-id'}],
				},
			});
		}
		return jsonResponse({
			payment: {id: 'payment-id', order_id: squareOrderId, status: 'COMPLETED', total_money: {amount: 4199, currency: 'CAD'}},
		});
	});
	assert.equal(await mismatchedAmount.service.isPaymentComplete(localOrderId, squareOrderId, 4200), false);
});
