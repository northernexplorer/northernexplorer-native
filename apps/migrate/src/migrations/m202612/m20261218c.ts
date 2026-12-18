export const m20261218c: string[] = [
	`with tracking as (
		select "executed_at" as cutoff
		from "migration"
		where "migration_key" = 'm20261218b'
	), historical_events as (
		select "user_id", 20 as score_delta, "created_at"::timestamptz as changed_at
		from "review"
		where "status" = 'Approved'
		union all
		select "user_id", 10 as score_delta, "created_at" as changed_at
		from "image"
		where "status" = 'Approved'
		union all
		select i."user_id", 1 as score_delta, l."created_at" as changed_at
		from "image_like" l
		join "image" i on i."id" = l."image_id"
		union all
		select r."user_id", 1 as score_delta, l."created_at" as changed_at
		from "review_like" l
		join "review" r on r."id" = l."review_id"
		union all
		select "user_id", 10 as score_delta, "updated_at" as changed_at
		from "point_of_interest_suggestion"
		where "status" = 'Approved'
	)
	insert into "user_score_change" ("user_id", "score_delta", "changed_at")
	select h."user_id", h.score_delta, h.changed_at
	from historical_events h
	cross join tracking t
	where h.changed_at < t.cutoff;`,
];
