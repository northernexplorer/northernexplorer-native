import {CheckoutPricing} from './Cart';
import {DiscountKind, DiscountTarget} from './DiscountCodeController';

export enum OrderStatusEnum {
	Pending = 'Pending',
	Paid = 'Paid',
	Shipped = 'Shipped',
	Delivered = 'Delivered',
	Canceled = 'Canceled',
}

export type ShippingAddress = {
	fullName: string;
	line1: string;
	line2: string;
	city: string;
	region: string;
	postalCode: string;
	country: string;
};

export type PaymentMethod = 'E_TRANSFER' | 'SQUARE';

export type OrderItemType = {
	id: string;
	productId: string;
	name: string;
	description: string;
	price: string;
	imageUrl: string | null;
	quantity: number;
};

export type OrderType = {
	id: string;
	status: OrderStatusEnum;
	createdAt: Date;
	shippingAddress: ShippingAddress | null;
	paymentMethod: PaymentMethod | null;
	paymentUrl: string | null;
	pricing: CheckoutPricing | null;
	discountCode: string | null;
	discountKind: DiscountKind | null;
	discountTarget: DiscountTarget | null;
	discountValue: number | null;
	purchaser: {id: string; firstName: string; lastName: string; username: string; email: string};
	items: OrderItemType[];
};

export const OrderController = {
	getMine: {
		params: {} as Record<string, never>,
		response: null as unknown as OrderType[],
	},
	getAll: {
		params: {} as Record<string, never>,
		response: null as unknown as OrderType[],
	},
	updateStatus: {
		params: {} as {id: string; status: OrderStatusEnum},
		response: {} as {success: boolean},
	},
};
