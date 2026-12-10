export const m20261209: string[] = [
	`update "subscription" as subscription
		set "renewal_date" = null, "version" = subscription."version" + 1
		from "subscription_level" as level
		where subscription."subscription_level_id" = level."id"
			and level."name" = 'Core'
			and subscription."renewal_date" is not null;`,
];
