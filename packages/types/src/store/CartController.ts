import {CartItemType} from './Cart';

export type CartSaveParams = {
	id?: string;
	items: CartItemType[];
};

export type CartSaveResponse = {
	id: string;
};

export const CartController = {
	save: {
		params: {} as CartSaveParams,
		response: null as unknown as CartSaveResponse,
	},
};
