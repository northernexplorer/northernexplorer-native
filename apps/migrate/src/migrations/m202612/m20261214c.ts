export const m20261214c: string[] = [
	`alter table "store_order" add column "shipping_address" jsonb null;
	alter table "store_order" add column "payment_method" varchar(255) null;
	alter table "store_order" add constraint "store_order_checkout_details_check" check (
		("shipping_address" is null and "payment_method" is null) or
		("shipping_address" is not null and "payment_method" is not null and "payment_method" = 'E_TRANSFER'
			and coalesce(jsonb_typeof("shipping_address"->'fullName') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'line1') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'line2') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'city') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'region') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'postalCode') = 'string', false)
			and coalesce(jsonb_typeof("shipping_address"->'country') = 'string', false))
	);`,
];
