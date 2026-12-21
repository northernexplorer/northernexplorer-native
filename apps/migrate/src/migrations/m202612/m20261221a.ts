export const m20261221a: string[] = [
	`alter table "store_order" drop constraint "store_order_checkout_details_check";
	alter table "store_order" drop constraint "store_order_square_checkout_check";
	alter table "store_order" drop column "payment_method";
	alter table "store_order" add constraint "store_order_checkout_details_check" check (
		"shipping_address" is null or (
			coalesce(jsonb_typeof("shipping_address"->'fullName') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'line1') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'line2') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'city') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'region') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'postalCode') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'country') = 'string', false))
	);
	alter table "store_order" add constraint "store_order_square_checkout_check" check (
		("square_order_id" is null and "square_payment_link_id" is null and "payment_url" is null) or
		("square_order_id" is not null and "square_payment_link_id" is not null and "payment_url" like 'https://%')
	);`,
];
