-- O peso e os ml por kg valem a partir de effective_on. A primeira linha marca o primeiro dia de uso.
create table goal_setting (
  effective_on date primary key,
  weight_tenths int not null check (weight_tenths between 300 and 3000),
  ml_per_kg int not null check (ml_per_kg between 20 and 60)
);

create table water_entry (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  amount_ml int not null check (amount_ml between 1 and 2000),
  created_at timestamptz not null default now()
);
create index water_entry_day_idx on water_entry (day);

create table push_subscription (
  endpoint text primary key,
  p256dh text not null,
  auth text not null
);

create table reminder_sent (
  day date,
  slot int check (slot in (11, 15, 19)),
  primary key (day, slot)
);

-- Uma linha só.
create table access_attempt (
  id int primary key check (id = 1),
  failed int not null,
  locked_until timestamptz
);
insert into access_attempt (id, failed) values (1, 0);
