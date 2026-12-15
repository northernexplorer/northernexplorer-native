import {CheckoutPricing, RateTypeEnum} from '@northernexplorer/types';
import {RateRepository} from '../../system/repositories/RateRepository';
import {Product} from '../entities/Product';

export class CheckoutPricingError extends Error {}

export class CheckoutPricingService {
	async calculate(items: {product: Product; quantity: number}[], rates: RateRepository): Promise<CheckoutPricing> {
		let subtotal = 0;
		let totalWeightGrams = 0;
		for (const {product, quantity} of items) {
			if (!Number.isSafeInteger(quantity) || quantity <= 0) throw new CheckoutPricingError('Invalid cart quantity');
			if (!Number.isFinite(product.weight) || product.weight <= 0) throw new CheckoutPricingError('Invalid product weight');
			const price = Number(product.price);
			if (!product.price.trim() || !Number.isFinite(price) || price < 0) throw new CheckoutPricingError('Invalid product price');
			subtotal += price * quantity;
			totalWeightGrams += product.weight * quantity;
		}
		if (!Number.isFinite(totalWeightGrams) || !Number.isFinite(subtotal)) throw new CheckoutPricingError('Invalid cart totals');
		const now = new Date();
		const [shippingRate, gstRate] = await Promise.all([
			rates.getEffective(RateTypeEnum.Shipping, now),
			rates.getEffective(RateTypeEnum.GST, now),
		]);
		if (
			!shippingRate ||
			!gstRate ||
			!Number.isFinite(shippingRate.rate) ||
			shippingRate.rate < 0 ||
			!Number.isFinite(gstRate.rate) ||
			gstRate.rate < 0
		) {
			throw new CheckoutPricingError('Missing or invalid checkout rate');
		}
		const toCents = (amount: number) => Math.round((amount + Number.EPSILON * Math.max(1, amount)) * 100);
		const subtotalCents = toCents(subtotal);
		const shippingCents = toCents(Math.ceil(totalWeightGrams / 1000) * shippingRate.rate);
		const gstCents = Math.round((subtotalCents + shippingCents) * gstRate.rate);
		const totalCents = subtotalCents + shippingCents + gstCents;
		if (![subtotalCents, shippingCents, gstCents, totalCents].every(Number.isSafeInteger)) throw new CheckoutPricingError('Invalid cart totals');
		return {
			subtotal: subtotalCents / 100,
			shipping: shippingCents / 100,
			gst: gstCents / 100,
			total: totalCents / 100,
			totalWeightGrams,
			shippingRate: shippingRate.rate,
			gstRate: gstRate.rate,
		};
	}
}
