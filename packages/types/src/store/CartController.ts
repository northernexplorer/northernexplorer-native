import {CartGetResponse, CartType} from './Cart';
import {PaymentMethod, ShippingAddress} from './OrderController';

export type CartGetParams = Record<string, never>;

export type CartAddParams = {
	productId: string;
};

export type CartUpdateParams = {
	productId: string;
	quantity: number;
};

export type CartRemoveParams = {
	productId: string;
};

export type CartCheckoutParams = {shippingAddress: ShippingAddress; paymentMethod: PaymentMethod};
export type CartCheckoutResponse = {id: string; paymentUrl: string | null};

export const CartController = {
	get: {
		params: {} as CartGetParams,
		response: null as unknown as CartGetResponse,
	},
	add: {
		params: {} as CartAddParams,
		response: null as unknown as CartType,
	},
	update: {
		params: {} as CartUpdateParams,
		response: null as unknown as CartType,
	},
	remove: {
		params: {} as CartRemoveParams,
		response: null as unknown as CartType,
	},
	applyDiscount: {
		params: {} as {code: string},
		response: null as unknown as CartType,
	},
	removeDiscount: {
		params: {} as Record<string, never>,
		response: null as unknown as CartType,
	},
	checkout: {
		params: {} as CartCheckoutParams,
		response: null as unknown as CartCheckoutResponse,
	},
};
