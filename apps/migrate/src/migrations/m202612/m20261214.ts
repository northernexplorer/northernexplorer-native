export const m20261214: string[] = [
	`create table "store_order" (
		"id" uuid not null,
		"user_id" uuid not null,
		"created_at" timestamptz not null,
		constraint "store_order_pkey" primary key ("id"),
		constraint "store_order_user_id_foreign" foreign key ("user_id") references "user" ("id") on update cascade
	);
	create index "store_order_user_id_index" on "store_order" ("user_id");
	create table "order_item" (
		"id" uuid not null,
		"order_id" uuid not null,
		"product_id" uuid not null,
		"name" text not null,
		"description" text not null,
		"price" numeric not null,
		"currency_code" varchar(3) not null,
		"image_url" text null,
		"quantity" integer not null,
		constraint "order_item_pkey" primary key ("id"),
		constraint "order_item_quantity_check" check ("quantity" > 0),
		constraint "order_item_order_id_foreign" foreign key ("order_id") references "store_order" ("id") on update cascade on delete cascade
	);
	create index "order_item_order_id_index" on "order_item" ("order_id");`,
];
