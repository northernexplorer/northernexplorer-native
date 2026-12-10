export const m20261209c: string[] = [
	`update "subscription_level" as level
		set "cost" = prices."cost", "version" = level."version" + 1
		from (values ('Trailblazer', 8.99), ('Explorer', 16.99), ('Pioneer', 32.99)) as prices("name", "cost")
		where level."name" = prices."name" and level."cost" is distinct from prices."cost";`,
];
