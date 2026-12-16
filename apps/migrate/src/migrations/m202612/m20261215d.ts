export const m20261215d: string[] = [
	`create table "rate" ("id" uuid not null, "type" text not null, "rate" double precision not null, "effective_date" timestamptz not null, constraint "rate_pkey" primary key ("id"), constraint "rate_type_check" check ("type" in ('shipping', 'GST')), constraint "rate_value_check" check ("rate" >= 0 and "rate" < 'Infinity'::double precision));`,
];
