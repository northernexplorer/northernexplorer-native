export const m20261201: string[] = [
	`create table "point_of_interest_list" (
		"id" uuid not null,
		"name" text not null,
		"is_default" boolean not null,
		"user_id" uuid not null,
		"created_at" timestamptz not null,
		constraint "point_of_interest_list_pkey" primary key ("id"),
		constraint "point_of_interest_list_user_id_name_unique" unique ("user_id", "name"),
		constraint "point_of_interest_list_user_id_foreign" foreign key ("user_id") references "user" ("id") on delete cascade
	);`,
	`insert into "point_of_interest_list" ("id", "name", "is_default", "user_id", "created_at")
		select gen_random_uuid(), 'Favorites', true, "id", CURRENT_TIMESTAMP from "user";`,
	`alter table "point_of_interest_favorite" add column "list_id" uuid null;`,
	`update "point_of_interest_favorite" as favorite
		set "list_id" = list."id"
		from "point_of_interest_list" as list
		where list."user_id" = favorite."user_id" and list."is_default" = true;`,
	`alter table "point_of_interest_favorite" alter column "list_id" set not null;`,
	`alter table "point_of_interest_favorite" drop constraint "point_of_interest_favorite_point_of_interest_id_user_id_unique";`,
	`alter table "point_of_interest_favorite" rename to "point_of_interest_list_item";`,
	`alter table "point_of_interest_list_item" rename constraint "point_of_interest_favorite_pkey" to "point_of_interest_list_item_pkey";`,
	`alter table "point_of_interest_list_item" rename constraint "point_of_interest_favorite_point_of_interest_id_foreign" to "point_of_interest_list_item_point_of_interest_id_foreign";`,
	`alter table "point_of_interest_list_item" rename constraint "point_of_interest_favorite_user_id_foreign" to "point_of_interest_list_item_user_id_foreign";`,
	`alter table "point_of_interest_list_item" add constraint "point_of_interest_list_item_list_id_point_of_interest_id_unique" unique ("list_id", "point_of_interest_id");`,
	`alter table "point_of_interest_list_item" add constraint "point_of_interest_list_item_list_id_foreign" foreign key ("list_id") references "point_of_interest_list" ("id") on delete cascade;`,
];
