export const m20261213: string[] = [
	`create table "cart" (
		"id" uuid not null,
		"user_id" uuid not null,
		constraint "cart_pkey" primary key ("id"),
		constraint "cart_user_id_unique" unique ("user_id"),
		constraint "cart_user_id_foreign" foreign key ("user_id") references "user" ("id") on update cascade on delete cascade
	);
	insert into "cart" ("id", "user_id") select gen_random_uuid(), "id" from "user";

	create table "cart_item" (
		"id" uuid not null,
		"cart_id" uuid not null,
		"product_id" uuid not null,
		"quantity" integer not null,
		constraint "cart_item_pkey" primary key ("id"),
		constraint "cart_item_cart_product_unique" unique ("cart_id", "product_id"),
		constraint "cart_item_quantity_check" check ("quantity" > 0),
		constraint "cart_item_cart_id_foreign" foreign key ("cart_id") references "cart" ("id") on update cascade on delete cascade,
		constraint "cart_item_product_id_foreign" foreign key ("product_id") references "product" ("id") on update cascade on delete cascade
	);`,
];
