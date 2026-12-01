export const m20261130: string[] = [
	`create table "user_service" (
		"id" uuid not null,
		"version" integer not null,
		"password_hash" text not null,
		"password_created_at" timestamptz not null,
		"user_id" uuid not null,
		constraint "user_service_pkey" primary key ("id"),
		constraint "user_service_user_id_unique" unique ("user_id"),
		constraint "user_service_user_id_foreign" foreign key ("user_id") references "user" ("id") on delete cascade
	);`,
	`insert into "user_service" ("id", "version", "password_hash", "password_created_at", "user_id")
		select gen_random_uuid(), 1, "password_hash", "created_at", "id" from "user";`,
	`alter table "user" drop column "password_hash";`,
];
