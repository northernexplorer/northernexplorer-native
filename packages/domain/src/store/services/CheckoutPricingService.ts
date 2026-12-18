import {CheckoutPricing, DiscountKind, DiscountTarget, RateTypeEnum} from '@northernexplorer/types';
import {RateRepository} from '../../system/repositories/RateRepository';
import {Product} from '../entities/Product';
import {DiscountCode} from '../entities/DiscountCode';

export class CheckoutPricingError extends Error {}

export class CheckoutPricingService {
	async calculate(
		items: {product: Product; quantity: number}[],
		rates: RateRepository,
		discount: DiscountCode | null = null,
	): Promise<CheckoutPricing> {
		if (discount && discount.limit !== null && discount.uses >= discount.limit) {
			throw new CheckoutPricingError('This discount code has reached its usage limit.');
		}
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
		const baseCents = discount?.target === DiscountTarget.Shipping ? shippingCents : subtotalCents;
		const discountCents = discount
			? Math.min(
					baseCents,
					discount.kind === DiscountKind.Percentage ? Math.round((baseCents * discount.value) / 100) : toCents(discount.value),
				)
			: 0;
		const gstCents = Math.round((subtotalCents + shippingCents - discountCents) * gstRate.rate);
		const totalCents = subtotalCents + shippingCents - discountCents + gstCents;
		if (![subtotalCents, shippingCents, discountCents, gstCents, totalCents].every(Number.isSafeInteger))
			throw new CheckoutPricingError('Invalid cart totals');
		return {
			subtotal: subtotalCents / 100,
			shipping: shippingCents / 100,
			discount: discountCents / 100,
			gst: gstCents / 100,
			total: totalCents / 100,
			totalWeightGrams,
			shippingRate: shippingRate.rate,
			gstRate: gstRate.rate,
		};
	}
}
