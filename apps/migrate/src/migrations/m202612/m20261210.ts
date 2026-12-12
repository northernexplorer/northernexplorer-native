export const m20261210: string[] = [
	`create table "product" (
		"id" uuid not null default gen_random_uuid(),
		"name" text not null,
		"description" text not null,
		"price" numeric not null,
		"currency_code" varchar(3) not null,
		"image_url" text,
		constraint "product_pkey" primary key ("id"),
		constraint "product_price_check" check ("price" >= 0),
		constraint "product_currency_code_check" check ("currency_code" ~ '^[A-Z]{3}$')
	);`,
];
