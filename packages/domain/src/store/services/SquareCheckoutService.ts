import {getDomainConfig, DomainConfig} from '../../config';

type SquareCheckoutConfig = Pick<DomainConfig, 'WEB_URL'> &
	Partial<Pick<DomainConfig, 'SQUARE_ACCESS_TOKEN' | 'SQUARE_LOCATION_ID' | 'SQUARE_ENVIRONMENT'>>;

type SquareMoney = {amount?: number; currency?: string};

type SquarePaymentLinkResponse = {
	payment_link?: {id?: string; order_id?: string; url?: string};
};

type SquareErrorResponse = {errors?: {code?: unknown}[]};

type SquareOrderResponse = {
	order?: {
		id?: string;
		location_id?: string;
		reference_id?: string;
		total_money?: SquareMoney;
		tenders?: {id?: string; payment_id?: string}[];
	};
};

type SquarePaymentResponse = {
	payment?: {
		id?: string;
		order_id?: string;
		status?: string;
		total_money?: SquareMoney;
	};
};

export type SquarePaymentLink = {paymentLinkId: string; squareOrderId: string; paymentUrl: string};
export type SquareCheckoutProvider = Pick<SquareCheckoutService, 'createPaymentLink'>;

export class SquareCheckoutService {
	constructor(
		private readonly configuration?: SquareCheckoutConfig,
		private readonly fetcher: typeof fetch = fetch,
	) {}

	async createPaymentLink(orderId: string, amountCents: number): Promise<SquarePaymentLink> {
		if (!Number.isSafeInteger(amountCents) || amountCents <= 0) throw new Error('Square checkout requires a positive total');
		const config = this.getConfiguration();
		const response = await this.request(config, '/v2/online-checkout/payment-links', {
			method: 'POST',
			body: JSON.stringify({
				idempotency_key: orderId,
				description: `Northern Explorer order ${orderId}`,
				order: {
					location_id: config.SQUARE_LOCATION_ID,
					reference_id: orderId,
					line_items: [
						{
							name: `Northern Explorer order ${orderId}`,
							quantity: '1',
							base_price_money: {amount: amountCents, currency: 'CAD'},
						},
					],
				},
				checkout_options: {redirect_url: `${config.WEB_URL.replace(/\/$/, '')}/store`},
			}),
		});
		const result = (await this.readJson(response)) as SquarePaymentLinkResponse;
		const paymentLink = result.payment_link;
		if (!paymentLink?.id || !paymentLink.order_id || !paymentLink.url) throw new Error('Square did not return a valid checkout link');
		const paymentUrl = new URL(paymentLink.url);
		if (paymentUrl.protocol !== 'https:') throw new Error('Square returned an invalid checkout URL');
		return {paymentLinkId: paymentLink.id, squareOrderId: paymentLink.order_id, paymentUrl: paymentUrl.toString()};
	}

	async isPaymentComplete(orderId: string, squareOrderId: string, amountCents: number): Promise<boolean> {
		if (!Number.isSafeInteger(amountCents) || amountCents <= 0) return false;
		const config = this.getConfiguration();
		const result = (await this.readJson(
			await this.request(config, `/v2/orders/${encodeURIComponent(squareOrderId)}`, {method: 'GET'}),
		)) as SquareOrderResponse;
		const order = result.order;
		if (
			order?.id !== squareOrderId ||
			order.location_id !== config.SQUARE_LOCATION_ID ||
			order.reference_id !== orderId ||
			!this.matchesMoney(order.total_money, amountCents)
		) {
			return false;
		}
		const paymentIds = [
			...new Set((order.tenders ?? []).map(tender => tender.payment_id ?? tender.id).filter((id): id is string => Boolean(id))),
		];
		if (!paymentIds.length) return false;

		const payments = await Promise.all(
			paymentIds.map(async paymentId => {
				const response = (await this.readJson(
					await this.request(config, `/v2/payments/${encodeURIComponent(paymentId)}`, {method: 'GET'}),
				)) as SquarePaymentResponse;
				return {paymentId, payment: response.payment};
			}),
		);
		let completedCents = 0;
		for (const {paymentId, payment} of payments) {
			if (payment?.status !== 'COMPLETED' || payment.order_id !== squareOrderId) continue;
			if (payment.id !== paymentId || !Number.isSafeInteger(payment.total_money?.amount) || payment.total_money!.amount! <= 0) return false;
			if (payment.total_money?.currency !== 'CAD') return false;
			completedCents += payment.total_money.amount!;
			if (!Number.isSafeInteger(completedCents)) return false;
		}
		return completedCents === amountCents;
	}

	private getConfiguration(): SquareCheckoutConfig & {SQUARE_ACCESS_TOKEN: string; SQUARE_LOCATION_ID: string} {
		const config = this.configuration ?? getDomainConfig();
		if (!config.SQUARE_ACCESS_TOKEN?.trim() || !config.SQUARE_LOCATION_ID?.trim()) throw new Error('Square checkout is not configured');
		if (config.SQUARE_ENVIRONMENT && !['sandbox', 'production'].includes(config.SQUARE_ENVIRONMENT)) {
			throw new Error('Invalid Square environment configuration');
		}
		return config as SquareCheckoutConfig & {SQUARE_ACCESS_TOKEN: string; SQUARE_LOCATION_ID: string};
	}

	private async request(config: SquareCheckoutConfig & {SQUARE_ACCESS_TOKEN: string}, path: string, init: RequestInit): Promise<Response> {
		const baseUrl = config.SQUARE_ENVIRONMENT === 'sandbox' ? 'https://connect.squareupsandbox.com' : 'https://connect.squareup.com';
		return this.fetcher(`${baseUrl}${path}`, {
			...init,
			headers: {
				Authorization: `Bearer ${config.SQUARE_ACCESS_TOKEN}`,
				'Content-Type': 'application/json',
				'Square-Version': '2026-11-18',
			},
		});
	}

	private async readJson(response: Response): Promise<unknown> {
		if (!response.ok) {
			let code: string | undefined;
			try {
				const result = (await response.json()) as SquareErrorResponse;
				code = (Array.isArray(result.errors) ? result.errors : [])
					.map(error => error.code)
					.find((candidate): candidate is string => typeof candidate === 'string' && /^[A-Z0-9_]{1,64}$/.test(candidate));
			} catch {
				// Use the status alone when Square returns an unreadable error response.
			}
			throw new Error(`Square API request failed with status ${response.status}${code ? ` (${code})` : ''}`);
		}
		return response.json();
	}

	private matchesMoney(money: SquareMoney | undefined, amountCents: number): boolean {
		return money?.amount === amountCents && money.currency === 'CAD';
	}
}
