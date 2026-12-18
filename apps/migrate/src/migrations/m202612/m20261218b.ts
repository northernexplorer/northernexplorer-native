export const m20261218b: string[] = [
	`create table "user_score_change" (
		"id" uuid not null default gen_random_uuid(),
		"user_id" varchar(255) not null,
		"score_delta" integer not null,
		"changed_at" timestamptz not null default CURRENT_TIMESTAMP,
		constraint "user_score_change_pkey" primary key ("id"),
		constraint "user_score_change_user_id_foreign" foreign key ("user_id") references "user" ("id") on delete cascade
	);`,
	`create index "user_score_change_changed_at_index" on "user_score_change" ("changed_at");`,
	`create function record_user_score_change() returns trigger as $$
	begin
		if old.score is distinct from new.score then
			insert into "user_score_change" ("user_id", "score_delta")
			values (new.id, new.score - old.score);
		end if;
		return new;
	end;
	$$ language plpgsql;`,
	`create trigger "user_score_change_trigger"
		after update of "score" on "user"
		for each row execute function record_user_score_change();`,
];
