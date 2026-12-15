export type CartItemType = {
	productId: string;
	quantity: number;
};

export type CartType = {
	userId: string;
	items: CartItemType[];
};

export type CheckoutPricing = {
	subtotal: number;
	shipping: number;
	gst: number;
	total: number;
	totalWeightGrams: number;
	shippingRate: number;
	gstRate: number;
};

export type CartGetResponse = CartType & {pricing: CheckoutPricing | null};
