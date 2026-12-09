export const m20261209b: string[] = [
	`alter table "subscription" add column "is_manual" boolean not null default false;`,
	`update "subscription" as subscription
		set "is_manual" = true, "version" = subscription."version" + 1
		from "subscription_level" as level
		where subscription."subscription_level_id" = level."id"
			and level."name" <> 'Core'
			and subscription."renewal_date" is null;`,
];
