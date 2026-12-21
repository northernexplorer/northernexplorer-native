export const m20261221: string[] = [
	`alter table "store_order" drop constraint "store_order_checkout_details_check";
	alter table "store_order"
		add column "square_order_id" text null,
		add column "square_payment_link_id" text null,
		add column "payment_url" text null;
	alter table "store_order" add constraint "store_order_checkout_details_check" check (
		("shipping_address" is null and "payment_method" is null) or
		("shipping_address" is not null and "payment_method" is not null and "payment_method" in ('E_TRANSFER', 'SQUARE')
			and coalesce(jsonb_typeof("shipping_address"->'fullName') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'line1') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'line2') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'city') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'region') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'postalCode') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'country') = 'string', false))
	);
	alter table "store_order" add constraint "store_order_square_checkout_check" check (
		("payment_method" = 'SQUARE' and "square_order_id" is not null and "square_payment_link_id" is not null and "payment_url" like 'https://%') or
		("payment_method" is distinct from 'SQUARE' and "square_order_id" is null and "square_payment_link_id" is null and "payment_url" is null)
	);`,
];
