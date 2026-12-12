export type CartItemType = {
	productId: string;
	quantity: number;
};

export type CartType = {
	userId: string;
	items: CartItemType[];
};
