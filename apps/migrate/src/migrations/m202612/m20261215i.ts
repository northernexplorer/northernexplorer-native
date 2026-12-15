export const m20261215i: string[] = [
	`lock table "discount_code" in access exclusive mode;`,
	`do $$
	declare collisions text;
	begin
		select string_agg(quote_literal(normalized_code), ', ' order by normalized_code) into collisions
		from (
			select upper("code") as normalized_code
			from "discount_code"
			group by upper("code")
			having count(*) > 1
		) duplicates;
		if collisions is not null then
			raise exception 'Cannot uppercase discount codes: collisions for %. Resolve the conflicting records before retrying.', collisions;
		end if;
	end $$;`,
	`update "discount_code" set "code" = upper("code") where "code" <> upper("code");`,
	`alter table "discount_code" add constraint "discount_code_code_uppercase_check" check ("code" = upper("code"));`,
];
