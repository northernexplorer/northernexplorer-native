export type CartItemType = {
	productId: string;
	quantity: number;
};

export type CartType = {
	items: CartItemType[];
};
