create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  street_address text not null default '',
  landmark text not null default '',
  city text not null default '',
  region text not null default '',
  postal_code text not null default '',
  country text not null default 'Nigeria',
  measurement_unit text not null default 'cm' check (measurement_unit in ('cm', 'in')),
  measurements jsonb not null default '{}'::jsonb check (jsonb_typeof(measurements) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles add column if not exists street_address text not null default '';
alter table public.profiles add column if not exists landmark text not null default '';
alter table public.profiles add column if not exists city text not null default '';
alter table public.profiles add column if not exists region text not null default '';
alter table public.profiles add column if not exists postal_code text not null default '';
alter table public.profiles add column if not exists country text not null default 'Nigeria';
alter table public.profiles add column if not exists measurement_unit text not null default 'cm';
alter table public.profiles add column if not exists measurements jsonb not null default '{}'::jsonb;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.store_products (
  id text primary key,
  name text not null,
  kind text not null check (kind in ('design', 'accessory')),
  price bigint not null check (price >= 0),
  sale_price bigint check (sale_price is null or (sale_price >= 0 and sale_price < price)),
  fulfillment_status text not null default 'made_to_order' check (fulfillment_status in ('made_to_order', 'ready_to_ship')),
  image text,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.store_products add column if not exists quantity integer check (quantity is null or quantity >= 0);
alter table public.store_products add column if not exists admin_quantity integer;

create table if not exists public.cart_items (
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null references public.store_products (id) on delete cascade,
  quantity integer not null check (quantity between 1 and 99),
  updated_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table if not exists public.saved_inspiration (
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete restrict,
  status text not null default 'placed'
    check (status in ('placed', 'received', 'payment_confirmed', 'shipped', 'delivered', 'cancelled')),
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  payment_provider text not null default 'flutterwave'
    check (payment_provider in ('flutterwave', 'paystack', 'wise')),
  payment_currency text not null default 'NGN'
    check (payment_currency in ('NGN', 'EUR', 'USD', 'GBP')),
  payment_amount numeric(14, 2),
  exchange_rate numeric(18, 8),
  paid_at timestamptz,
  refunded_at timestamptz,
  cancellation_status text not null default 'none'
    check (cancellation_status in ('none', 'requested', 'approved', 'declined')),
  cancellation_requested_at timestamptz,
  cancellation_resolved_at timestamptz,
  cancellation_reason text,
  cancellation_refund_eligible boolean not null default false,
  courier text,
  tracking_number text,
  tracking_url text,
  customer_name text not null,
  customer_email text not null,
  phone text not null,
  shipping_address text not null,
  subtotal bigint not null default 0 check (subtotal >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id text,
  product_name text not null,
  product_kind text not null check (product_kind in ('design', 'accessory')),
  fulfillment_status text not null default 'made_to_order' check (fulfillment_status in ('made_to_order', 'ready_to_ship')),
  image text,
  quantity integer not null check (quantity between 1 and 99),
  unit_price bigint not null check (unit_price >= 0),
  line_total bigint not null check (line_total >= 0)
);

alter table public.order_items add column if not exists size text;
alter table public.orders add column if not exists discount_code text;
alter table public.orders add column if not exists discount_percent numeric;

create table if not exists public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  status text not null
    check (status in ('placed', 'received', 'payment_confirmed', 'shipped', 'delivered', 'cancelled')),
  changed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.orders add column if not exists payment_status text not null default 'pending';
alter table public.orders add column if not exists payment_provider text not null default 'flutterwave';
alter table public.orders add column if not exists payment_currency text not null default 'NGN';
alter table public.orders add column if not exists payment_amount numeric(14, 2);
alter table public.orders add column if not exists exchange_rate numeric(18, 8);
alter table public.orders add column if not exists paid_at timestamptz;
alter table public.orders add column if not exists refunded_at timestamptz;
alter table public.orders add column if not exists cancellation_status text not null default 'none';
alter table public.orders add column if not exists cancellation_requested_at timestamptz;
alter table public.orders add column if not exists cancellation_resolved_at timestamptz;
alter table public.orders add column if not exists cancellation_reason text;
alter table public.orders add column if not exists cancellation_refund_eligible boolean not null default false;
alter table public.orders add column if not exists courier text;
alter table public.orders add column if not exists tracking_number text;
alter table public.orders add column if not exists tracking_url text;
alter table public.orders drop constraint if exists orders_payment_provider_check;
alter table public.orders add constraint orders_payment_provider_check
  check (payment_provider in ('flutterwave', 'paystack', 'wise'));
alter table public.orders drop constraint if exists orders_cancellation_status_check;
alter table public.orders add constraint orders_cancellation_status_check
  check (cancellation_status in ('none', 'requested', 'approved', 'declined'));
update public.orders
set payment_status = 'paid'
where status in ('payment_confirmed', 'shipped', 'delivered') and payment_status = 'pending';
alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders drop constraint if exists orders_payment_currency_check;
alter table public.orders add constraint orders_payment_status_check
  check (payment_status in ('pending', 'paid', 'failed', 'refunded'));
alter table public.orders add constraint orders_payment_currency_check
  check (payment_currency in ('NGN', 'EUR', 'USD', 'GBP'));

create table if not exists public.consultation_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete restrict,
  request_type text not null check (request_type in ('fitting', 'custom_design')),
  consultation_mode text not null check (consultation_mode in ('in_person', 'video_call')),
  customer_name text not null,
  customer_email text not null,
  phone text not null,
  preferred_date date,
  preferred_time text,
  details jsonb not null default '{}'::jsonb,
  fee_ngn numeric(14, 2) not null default 15000,
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  payment_provider text not null default 'flutterwave'
    check (payment_provider in ('flutterwave', 'paystack', 'wise')),
  payment_currency text not null default 'NGN'
    check (payment_currency in ('NGN', 'EUR', 'USD', 'GBP')),
  payment_amount numeric(14, 2),
  exchange_rate numeric(18, 8),
  paid_at timestamptz,
  refunded_at timestamptz,
  cancellation_status text not null default 'none'
    check (cancellation_status in ('none', 'requested', 'approved', 'declined')),
  cancellation_requested_at timestamptz,
  cancellation_resolved_at timestamptz,
  cancellation_reason text,
  cancellation_refund_eligible boolean not null default false,
  status text not null default 'awaiting_payment'
    check (status in ('awaiting_payment', 'requested', 'scheduled', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.consultation_requests add column if not exists payment_provider text not null default 'flutterwave';
alter table public.consultation_requests add column if not exists paid_at timestamptz;
alter table public.consultation_requests add column if not exists refunded_at timestamptz;
alter table public.consultation_requests add column if not exists cancellation_status text not null default 'none';
alter table public.consultation_requests add column if not exists cancellation_requested_at timestamptz;
alter table public.consultation_requests add column if not exists cancellation_resolved_at timestamptz;
alter table public.consultation_requests add column if not exists cancellation_reason text;
alter table public.consultation_requests add column if not exists cancellation_refund_eligible boolean not null default false;
alter table public.consultation_requests drop constraint if exists consultation_requests_payment_provider_check;
alter table public.consultation_requests add constraint consultation_requests_payment_provider_check
  check (payment_provider in ('flutterwave', 'paystack', 'wise'));
alter table public.consultation_requests drop constraint if exists consultation_requests_cancellation_status_check;
alter table public.consultation_requests add constraint consultation_requests_cancellation_status_check
  check (cancellation_status in ('none', 'requested', 'approved', 'declined'));
update public.orders set paid_at = created_at where payment_status = 'paid' and paid_at is null;
update public.consultation_requests set paid_at = created_at where payment_status = 'paid' and paid_at is null;

create table if not exists public.payment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete restrict,
  order_id uuid references public.orders (id) on delete restrict,
  consultation_id uuid references public.consultation_requests (id) on delete restrict,
  provider text not null default 'flutterwave' check (provider in ('flutterwave', 'paystack', 'wise')),
  tx_ref text not null unique,
  amount numeric(14, 2) not null check (amount > 0),
  currency text not null check (currency in ('NGN', 'EUR', 'USD', 'GBP')),
  exchange_rate numeric(18, 8) not null check (exchange_rate > 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  provider_transaction_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((order_id is null) <> (consultation_id is null))
);
alter table public.store_products add column if not exists fulfillment_status text not null default 'made_to_order';
alter table public.store_products drop constraint if exists store_products_fulfillment_status_check;
alter table public.store_products add constraint store_products_fulfillment_status_check
  check (fulfillment_status in ('made_to_order', 'ready_to_ship'));
alter table public.order_items add column if not exists fulfillment_status text not null default 'made_to_order';
alter table public.order_items drop constraint if exists order_items_fulfillment_status_check;
alter table public.order_items add constraint order_items_fulfillment_status_check
  check (fulfillment_status in ('made_to_order', 'ready_to_ship'));
alter table public.payment_attempts add column if not exists provider text not null default 'flutterwave';
alter table public.payment_attempts drop constraint if exists payment_attempts_provider_check;
alter table public.payment_attempts add constraint payment_attempts_provider_check
  check (provider in ('flutterwave', 'paystack', 'wise'));
alter table public.payment_attempts drop constraint if exists payment_attempts_status_check;
alter table public.payment_attempts add constraint payment_attempts_status_check
  check (status in ('pending', 'paid', 'failed', 'refunded'));

create table if not exists public.notification_outbox (
  id bigint generated always as identity primary key,
  recipient text not null,
  subject text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create table if not exists public.notification_settings (
  key text primary key,
  value text not null
);
insert into public.notification_settings (key, value)
values ('atelier_email', 'geeteee420@gmail.com')
on conflict (key) do nothing;

create table if not exists public.site_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
insert into public.site_settings (key, value)
values ('consultation_fee_ngn', '15000')
on conflict (key) do nothing;

create index if not exists orders_user_created_idx on public.orders (user_id, created_at desc);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_status_history_order_idx on public.order_status_history (order_id, created_at);
create index if not exists consultations_user_created_idx on public.consultation_requests (user_id, created_at desc);
create index if not exists payment_attempts_order_idx on public.payment_attempts (order_id, created_at desc);
create index if not exists payment_attempts_consultation_idx on public.payment_attempts (consultation_id, created_at desc);
create unique index if not exists payment_attempts_provider_transaction_idx
  on public.payment_attempts (provider_transaction_id)
  where provider_transaction_id is not null;
create index if not exists notification_outbox_pending_idx on public.notification_outbox (created_at) where status = 'pending';

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

create or replace function public.admin_list_customers()
returns table (
  user_id uuid,
  email text,
  full_name text,
  phone text,
  registered_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;

  return query
  select
    u.id,
    u.email::text,
    coalesce(
      nullif(p.full_name, ''),
      nullif(u.raw_user_meta_data ->> 'full_name', ''),
      nullif(u.raw_user_meta_data ->> 'name', ''),
      'Customer'
    )::text,
    coalesce(p.phone, '')::text,
    u.created_at
  from auth.users as u
  left join public.profiles as p on p.id = u.id
  where not coalesce(u.is_anonymous, false)
    and not exists (
      select 1 from public.admin_users as a where a.user_id = u.id
    )
  order by u.created_at desc;
end;
$$;

create or replace function public.admin_set_consultation_fee(p_fee_ngn numeric)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;
  if p_fee_ngn is null or p_fee_ngn <= 0 or p_fee_ngn > 999999999999.99
    or p_fee_ngn <> trunc(p_fee_ngn) then
    raise exception 'Consultation fee must be a positive whole-naira amount within the supported range.';
  end if;

  insert into public.site_settings (key, value, updated_at)
  values ('consultation_fee_ngn', round(p_fee_ngn, 2)::text, now())
  on conflict (key) do update
  set value = excluded.value,
      updated_at = excluded.updated_at;
end;
$$;

create or replace function public.admin_set_exchange_rates(p_rates jsonb)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_currency text;
  v_rate numeric;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;
  if coalesce(jsonb_typeof(p_rates), '') <> 'object'
    or not (p_rates ? 'USD')
    or not (p_rates ? 'EUR')
    or not (p_rates ? 'GBP') then
    raise exception 'Enter rates for USD, EUR, and GBP.';
  end if;

  foreach v_currency in array array['USD', 'EUR', 'GBP'] loop
    if jsonb_typeof(p_rates -> v_currency) <> 'number' then
      raise exception 'Enter a numeric NGN rate for each currency.';
    end if;
    v_rate := (p_rates ->> v_currency)::numeric;
    if v_rate <= 0 or v_rate > 10000000 then
      raise exception 'Each currency rate must be greater than zero and within the supported range.';
    end if;

    insert into public.site_settings (key, value, updated_at)
    values ('exchange_rate_' || lower(v_currency), v_rate::text, now())
    on conflict (key) do update
    set value = excluded.value,
        updated_at = excluded.updated_at;
  end loop;
end;
$$;

create or replace function public.create_profile_for_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do update
  set full_name = excluded.full_name,
      phone = excluded.phone,
      updated_at = now();
  return new;
end;
$$;

drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
after insert on auth.users
for each row execute function public.create_profile_for_user();

insert into public.profiles (id, full_name, phone)
select
  id, 
  coalesce(raw_user_meta_data ->> 'full_name', ''),
  coalesce(raw_user_meta_data ->> 'phone', '')
from auth.users
on conflict (id) do nothing;

create or replace function public.record_order_status()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history (order_id, status, changed_by)
    values (new.id, new.status, auth.uid());
  elsif new.status is distinct from old.status then
    insert into public.order_status_history (order_id, status, changed_by)
    values (new.id, new.status, auth.uid());
  end if;
  return new;
end;
$$;

create or replace function public.touch_order_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists record_order_status_change on public.orders;
create trigger record_order_status_change
after insert or update of status on public.orders
for each row execute function public.record_order_status();

drop trigger if exists touch_order_updated_at on public.orders;
create trigger touch_order_updated_at
before update on public.orders
for each row execute function public.touch_order_updated_at();

create or replace function public.enforce_order_status_transition()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.status = old.status then
    return new;
  end if;

  if old.status = 'placed' and new.status = 'payment_confirmed' and new.payment_status = 'paid' then
    return new;
  elsif old.status = 'placed' and new.status = 'cancelled' then
    return new;
  elsif old.status = 'payment_confirmed' and new.status in ('received', 'cancelled') then
    return new;
  elsif old.status = 'received' and new.status = 'cancelled' then
    return new;
  elsif old.status = 'shipped' and new.status in ('delivered', 'cancelled') then
    return new;
  elsif old.status = 'received' and new.status = 'shipped' then
    return new;
  end if;

  raise exception 'Invalid order status transition: % to %', old.status, new.status;
end;
$$;

drop trigger if exists enforce_order_status_transition on public.orders;
create trigger enforce_order_status_transition
before update of status on public.orders
for each row execute function public.enforce_order_status_transition();

create or replace function public.sync_store_products(p_products jsonb)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_item jsonb;
  v_price bigint;
  v_sale_price bigint;
  v_fulfillment_status text;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;
  if p_products is null or jsonb_typeof(p_products) <> 'array' then
    raise exception 'Products must be supplied as an array.';
  end if;

  update public.store_products
  set is_active = false, updated_at = now()
  where is_active = true;

  for v_item in select value from jsonb_array_elements(p_products)
  loop
    if nullif(v_item ->> 'price', '') is null then
      continue;
    end if;
    v_price := (v_item ->> 'price')::bigint;
    if v_price < 0 then
      raise exception 'Product price cannot be negative.';
    end if;
    v_sale_price := nullif(v_item ->> 'salePrice', '')::bigint;
    if v_sale_price is not null and (v_sale_price < 0 or v_sale_price >= v_price) then
      v_sale_price := null;
    end if;
    v_fulfillment_status := coalesce(
      nullif(v_item ->> 'fulfillmentStatus', ''),
      case when v_item ->> 'kind' = 'accessory' then 'ready_to_ship' else 'made_to_order' end
    );
    if v_fulfillment_status not in ('made_to_order', 'ready_to_ship') then
      raise exception 'Invalid product fulfillment status.';
    end if;

    insert into public.store_products (id, name, kind, price, sale_price, fulfillment_status, image, is_active, quantity, admin_quantity, updated_at)
    values (
      v_item ->> 'id',
      v_item ->> 'name',
      v_item ->> 'kind',
      v_price,
      v_sale_price,
      v_fulfillment_status,
      nullif(v_item ->> 'image', ''),
      true,
      greatest(nullif(v_item ->> 'quantity', '')::integer, 0),
      greatest(nullif(v_item ->> 'quantity', '')::integer, 0),
      now()
    )
    on conflict (id) do update
    set name = excluded.name,
        kind = excluded.kind,
        price = excluded.price,
        sale_price = excluded.sale_price,
        fulfillment_status = excluded.fulfillment_status,
        image = excluded.image,
        is_active = true,
        quantity = case
          when excluded.admin_quantity is distinct from public.store_products.admin_quantity then excluded.quantity
          else public.store_products.quantity
        end,
        admin_quantity = excluded.admin_quantity,
        updated_at = now();
  end loop;
end;
$$;

create or replace function public.create_order(
  p_items jsonb,
  p_customer_name text,
  p_phone text,
  p_shipping_address text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order_id uuid;
  v_item jsonb;
  v_product public.store_products%rowtype;
  v_quantity integer;
  v_unit_price bigint;
  v_subtotal bigint := 0;
begin
  if auth.uid() is null then
    raise exception 'Sign in before placing an order.';
  end if;
  if nullif(trim(p_customer_name), '') is null
    or nullif(trim(p_phone), '') is null
    or nullif(trim(p_shipping_address), '') is null then
    raise exception 'Name, phone, and delivery address are required.';
  end if;
  if p_items is null
    or jsonb_typeof(p_items) <> 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 50 then
    raise exception 'Your cart must contain between 1 and 50 products.';
  end if;

  if (
    select count(*) from public.orders
    where user_id = auth.uid() and payment_status <> 'paid' and created_at > now() - interval '1 hour'
  ) >= 10 then
    raise exception 'Too many unpaid orders. Please complete or wait before starting another.';
  end if;
  if length(trim(p_customer_name)) > 120 or length(trim(p_phone)) > 40 or length(trim(p_shipping_address)) > 2000 then
    raise exception 'Name, phone, or address is too long.';
  end if;

  insert into public.orders (user_id, customer_name, customer_email, phone, shipping_address, subtotal)
  values (
    auth.uid(),
    trim(p_customer_name),
    coalesce(auth.jwt() ->> 'email', ''),
    trim(p_phone),
    trim(p_shipping_address),
    0
  )
  returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_quantity := (v_item ->> 'quantity')::integer;
    if v_quantity < 1 or v_quantity > 99 then
      raise exception 'Product quantity must be between 1 and 99.';
    end if;

    select * into v_product
    from public.store_products
    where id = v_item ->> 'product_id'
      and is_active = true;
    if not found then
      raise exception 'A product in your cart is no longer available.';
    end if;
    if v_product.quantity is not null and v_product.quantity < v_quantity then
      raise exception '% is sold out or has fewer than % left.', v_product.name, v_quantity;
    end if;

    v_unit_price := coalesce(v_product.sale_price, v_product.price);
    v_subtotal := v_subtotal + (v_unit_price * v_quantity);
    insert into public.order_items (
      order_id, product_id, product_name, product_kind, fulfillment_status, image, quantity, unit_price, line_total, size
    )
    values (
      v_order_id, v_product.id, v_product.name, v_product.kind, v_product.fulfillment_status, v_product.image,
      v_quantity, v_unit_price, v_unit_price * v_quantity, nullif(left(trim(coalesce(v_item ->> 'size', '')), 300), '')
    );
  end loop;

  update public.orders set subtotal = v_subtotal where id = v_order_id;
  return v_order_id;
end;
$$;

create or replace function public.confirm_payment(
  p_tx_ref text,
  p_provider_transaction_id text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_attempt public.payment_attempts%rowtype;
  v_order public.orders%rowtype;
  v_consultation public.consultation_requests%rowtype;
begin
  if nullif(trim(p_tx_ref), '') is null or nullif(trim(p_provider_transaction_id), '') is null then
    raise exception 'Transaction reference and provider transaction ID are required.';
  end if;

  select * into v_attempt
  from public.payment_attempts
  where tx_ref = p_tx_ref
  for update;
  if not found then
    raise exception 'Payment attempt not found.';
  end if;
  if v_attempt.status = 'failed' then
    raise exception 'This payment attempt is no longer active.';
  end if;
  if v_attempt.provider_transaction_id is not null
    and v_attempt.provider_transaction_id <> p_provider_transaction_id then
    raise exception 'Provider transaction ID does not match the recorded payment.';
  end if;

  if v_attempt.order_id is not null then
    select * into v_order
    from public.orders
    where id = v_attempt.order_id
    for update;
    if not found or v_order.user_id <> v_attempt.user_id then
      raise exception 'Payment order owner does not match.';
    end if;

    update public.payment_attempts
    set status = 'paid',
        provider_transaction_id = p_provider_transaction_id,
        updated_at = now()
    where id = v_attempt.id;
    if v_order.payment_status <> 'paid' then
      update public.orders
      set payment_status = 'paid',
          payment_provider = v_attempt.provider,
          payment_currency = v_attempt.currency,
          payment_amount = v_attempt.amount,
          exchange_rate = v_attempt.exchange_rate,
          paid_at = coalesce(paid_at, now()),
          status = case when status = 'placed' then 'payment_confirmed' else status end,
          updated_at = now()
      where id = v_order.id;
      update public.store_products as product
      set quantity = greatest(product.quantity - item.quantity, 0), updated_at = now()
      from public.order_items as item
      where item.order_id = v_order.id and item.product_id = product.id and product.quantity is not null;
    end if;
    delete from public.cart_items where user_id = v_attempt.user_id;
  elsif v_attempt.consultation_id is not null then
    select * into v_consultation
    from public.consultation_requests
    where id = v_attempt.consultation_id
    for update;
    if not found or v_consultation.user_id <> v_attempt.user_id then
      raise exception 'Consultation owner does not match.';
    end if;

    update public.payment_attempts
    set status = 'paid',
        provider_transaction_id = p_provider_transaction_id,
        updated_at = now()
    where id = v_attempt.id;
    if v_consultation.payment_status <> 'paid' then
      update public.consultation_requests
      set payment_status = 'paid',
          payment_provider = v_attempt.provider,
          payment_currency = v_attempt.currency,
          payment_amount = v_attempt.amount,
          exchange_rate = v_attempt.exchange_rate,
          paid_at = coalesce(paid_at, now()),
          status = case when status = 'awaiting_payment' then 'requested' else status end,
          updated_at = now()
      where id = v_consultation.id;
    end if;
  else
    raise exception 'Payment attempt is not linked to an order or consultation.';
  end if;
end;
$$;

create or replace function public.admin_set_order_status(
  p_order_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_status text;
  v_payment_status text;
  v_cancellation_status text;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;
  if p_status not in ('received', 'delivered', 'cancelled') then
    raise exception 'Invalid order status.';
  end if;
  select status, payment_status, cancellation_status into v_status, v_payment_status, v_cancellation_status
  from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found.';
  end if;
  if p_status <> 'cancelled' and v_payment_status <> 'paid' then
    raise exception 'Payment must be verified before processing an order.';
  end if;
  if p_status <> 'cancelled' and v_cancellation_status in ('requested', 'approved') then
    raise exception 'Resolve the cancellation request before processing this order.';
  end if;
  if p_status = 'cancelled' and v_payment_status = 'paid' and v_cancellation_status <> 'approved' then
    raise exception 'Review the customer cancellation request before cancelling a paid order.';
  end if;
  if p_status = 'received' and v_status <> 'payment_confirmed' then
    raise exception 'Only a payment-confirmed order can be accepted.';
  end if;
  if p_status = 'delivered' and v_status <> 'shipped' then
    raise exception 'Only a shipped order can be marked as delivered.';
  end if;

  update public.orders set status = p_status where id = p_order_id;
end;
$$;

create or replace function public.admin_set_order_shipping(
  p_order_id uuid,
  p_courier text,
  p_tracking_number text,
  p_tracking_url text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_status text;
  v_payment_status text;
  v_cancellation_status text;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;
  if nullif(trim(p_courier), '') is null or nullif(trim(p_tracking_number), '') is null then
    raise exception 'Courier and tracking number are required.';
  end if;
  if p_tracking_url is not null and trim(p_tracking_url) <> '' and trim(p_tracking_url) !~ '^https://' then
    raise exception 'Tracking links must use HTTPS.';
  end if;

  select status, payment_status, cancellation_status into v_status, v_payment_status, v_cancellation_status
  from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found.';
  end if;
  if v_payment_status <> 'paid' or v_status <> 'received' then
    raise exception 'Only paid orders can be marked as shipped.';
  end if;
  if v_cancellation_status = 'requested' then
    raise exception 'Resolve the cancellation request before shipping this order.';
  end if;

  update public.orders
  set courier = trim(p_courier),
      tracking_number = trim(p_tracking_number),
      tracking_url = nullif(trim(p_tracking_url), ''),
      status = 'shipped'
  where id = p_order_id;
end;
$$;

create or replace function public.request_order_cancellation(p_order_id uuid, p_reason text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_refund_eligible boolean;
begin
  if auth.uid() is null then
    raise exception 'Sign in before requesting an order cancellation.';
  end if;
  if nullif(trim(p_reason), '') is null or length(trim(p_reason)) > 500 then
    raise exception 'Add a cancellation reason of no more than 500 characters.';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found or v_order.user_id <> auth.uid() then
    raise exception 'Order not found.';
  end if;
  if v_order.payment_status <> 'paid' then
    raise exception 'Only paid orders can be cancelled from your account.';
  end if;
  if v_order.status in ('shipped', 'delivered', 'cancelled') then
    raise exception 'This order can no longer be cancelled from your account.';
  end if;
  if v_order.cancellation_status = 'requested' then
    raise exception 'A cancellation request is already being reviewed.';
  end if;

  v_refund_eligible := v_order.paid_at is not null and now() <= v_order.paid_at + interval '24 hours';
  update public.orders
  set cancellation_status = 'requested',
      cancellation_requested_at = now(),
      cancellation_resolved_at = null,
      cancellation_reason = trim(p_reason),
      cancellation_refund_eligible = v_refund_eligible
  where id = p_order_id;
  return v_refund_eligible;
end;
$$;

create or replace function public.request_consultation_cancellation(p_consultation_id uuid, p_reason text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_consultation public.consultation_requests%rowtype;
  v_refund_eligible boolean;
begin
  if auth.uid() is null then
    raise exception 'Sign in before requesting a consultation cancellation.';
  end if;
  if nullif(trim(p_reason), '') is null or length(trim(p_reason)) > 500 then
    raise exception 'Add a cancellation reason of no more than 500 characters.';
  end if;

  select * into v_consultation from public.consultation_requests where id = p_consultation_id for update;
  if not found or v_consultation.user_id <> auth.uid() then
    raise exception 'Consultation not found.';
  end if;
  if v_consultation.payment_status <> 'paid' or v_consultation.status in ('completed', 'cancelled') then
    raise exception 'This consultation can no longer be cancelled from your account.';
  end if;
  if v_consultation.cancellation_status = 'requested' then
    raise exception 'A cancellation request is already being reviewed.';
  end if;

  v_refund_eligible := v_consultation.paid_at is not null
    and now() <= v_consultation.paid_at + interval '24 hours';
  update public.consultation_requests
  set cancellation_status = 'requested',
      cancellation_requested_at = now(),
      cancellation_resolved_at = null,
      cancellation_reason = trim(p_reason),
      cancellation_refund_eligible = v_refund_eligible
  where id = p_consultation_id;
  return v_refund_eligible;
end;
$$;

create or replace function public.admin_resolve_order_cancellation(p_order_id uuid, p_approve boolean)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found or v_order.cancellation_status <> 'requested' then
    raise exception 'No order cancellation request is waiting for review.';
  end if;
  if p_approve and v_order.status in ('shipped', 'delivered', 'cancelled') then
    raise exception 'This order can no longer be cancelled.';
  end if;

  update public.orders
  set cancellation_status = case when p_approve then 'approved' else 'declined' end,
      cancellation_resolved_at = now(),
      status = case when p_approve then 'cancelled' else status end
  where id = p_order_id;
end;
$$;

create or replace function public.admin_resolve_consultation_cancellation(p_consultation_id uuid, p_approve boolean)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_consultation public.consultation_requests%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;
  select * into v_consultation from public.consultation_requests where id = p_consultation_id for update;
  if not found or v_consultation.cancellation_status <> 'requested' then
    raise exception 'No consultation cancellation request is waiting for review.';
  end if;

  update public.consultation_requests
  set cancellation_status = case when p_approve then 'approved' else 'declined' end,
      cancellation_resolved_at = now(),
      status = case when p_approve then 'cancelled' else status end,
      updated_at = now()
  where id = p_consultation_id;
end;
$$;

create or replace function public.admin_mark_order_refunded(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;
  update public.orders
  set payment_status = 'refunded', refunded_at = now(), updated_at = now()
  where id = p_order_id
    and status = 'cancelled'
    and cancellation_status = 'approved'
    and cancellation_refund_eligible
    and payment_status = 'paid';
  if not found then
    raise exception 'Only an approved, refundable cancellation can be marked refunded.';
  end if;
  update public.payment_attempts
  set status = 'refunded', updated_at = now()
  where order_id = p_order_id and status = 'paid';
end;
$$;

create or replace function public.admin_mark_consultation_refunded(p_consultation_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;
  update public.consultation_requests
  set payment_status = 'refunded', refunded_at = now(), updated_at = now()
  where id = p_consultation_id
    and status = 'cancelled'
    and cancellation_status = 'approved'
    and cancellation_refund_eligible
    and payment_status = 'paid';
  if not found then
    raise exception 'Only an approved, refundable cancellation can be marked refunded.';
  end if;
  update public.payment_attempts
  set status = 'refunded', updated_at = now()
  where consultation_id = p_consultation_id and status = 'paid';
end;
$$;

create or replace function public.enqueue_order_notifications()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_admin_email text;
  v_subject text;
  v_payload jsonb;
begin
  if new.payment_status <> 'paid' then
    return new;
  end if;
  select value into v_admin_email
  from public.notification_settings
  where key = 'atelier_email';
  if tg_op = 'UPDATE'
    and new.status is not distinct from old.status
    and new.tracking_number is not distinct from old.tracking_number
    and new.payment_status is not distinct from old.payment_status
    and new.cancellation_status is not distinct from old.cancellation_status then
    return new;
  end if;

  v_subject := 'Order ' || left(new.id::text, 8) || ' update: ' ||
    case new.cancellation_status
      when 'requested' then 'cancellation requested'
      when 'approved' then 'cancellation approved'
      when 'declined' then 'cancellation declined'
      else new.status
    end;
  v_payload := jsonb_build_object(
    'order_id', new.id,
    'status', new.status,
    'customer_name', new.customer_name,
    'customer_email', new.customer_email,
    'phone', new.phone,
    'shipping_address', new.shipping_address,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', order_item.product_name,
        'quantity', order_item.quantity,
        'line_total_ngn', order_item.line_total
      ) order by order_item.id)
      from public.order_items as order_item
      where order_item.order_id = new.id
    ), '[]'::jsonb),
    'courier', new.courier,
    'tracking_number', new.tracking_number,
    'tracking_url', new.tracking_url,
    'subtotal_ngn', new.subtotal,
    'payment_status', new.payment_status,
    'payment_currency', new.payment_currency,
    'payment_amount', new.payment_amount,
    'payment_provider', new.payment_provider,
    'cancellation_status', new.cancellation_status,
    'cancellation_requested_at', new.cancellation_requested_at,
    'cancellation_reason', new.cancellation_reason,
    'cancellation_refund_eligible', new.cancellation_refund_eligible
  );
  insert into public.notification_outbox (recipient, subject, payload)
  values (new.customer_email, v_subject, v_payload);
  if nullif(v_admin_email, '') is not null then
    insert into public.notification_outbox (recipient, subject, payload)
    values (v_admin_email, v_subject, v_payload);
  end if;
  return new;
end;
$$;

drop trigger if exists enqueue_order_notifications_after_change on public.orders;
create trigger enqueue_order_notifications_after_change
after insert or update of status, tracking_number, payment_status, cancellation_status on public.orders
for each row execute function public.enqueue_order_notifications();

create or replace function public.enqueue_consultation_notifications()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_admin_email text;
  v_subject text;
  v_payload jsonb;
begin
  if new.payment_status <> 'paid' or old.payment_status = 'paid' then
    return new;
  end if;

  select value into v_admin_email
  from public.notification_settings
  where key = 'atelier_email';
  v_subject := 'Paid consultation request: ' || new.request_type;
  v_payload := jsonb_build_object(
    'consultation_id', new.id,
    'request_type', new.request_type,
    'consultation_mode', new.consultation_mode,
    'customer_name', new.customer_name,
    'customer_email', new.customer_email,
    'phone', new.phone,
    'preferred_date', new.preferred_date,
    'preferred_time', new.preferred_time,
    'details', new.details,
    'fee_ngn', new.fee_ngn,
    'payment_currency', new.payment_currency,
    'payment_amount', new.payment_amount
  );
  insert into public.notification_outbox (recipient, subject, payload)
  values (new.customer_email, v_subject, v_payload);
  if nullif(v_admin_email, '') is not null then
    insert into public.notification_outbox (recipient, subject, payload)
    values (v_admin_email, v_subject, v_payload);
  end if;
  return new;
end;
$$;

drop trigger if exists enqueue_consultation_notifications_after_payment on public.consultation_requests;
create trigger enqueue_consultation_notifications_after_payment
after update of payment_status on public.consultation_requests
for each row execute function public.enqueue_consultation_notifications();

create or replace function public.enqueue_consultation_cancellation_notifications()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_admin_email text;
  v_subject text;
  v_payload jsonb;
begin
  if old.cancellation_status is not distinct from new.cancellation_status
    and (new.payment_status <> 'refunded' or old.payment_status = 'refunded') then
    return new;
  end if;
  if new.cancellation_status = 'none' and new.payment_status <> 'refunded' then
    return new;
  end if;

  select value into v_admin_email
  from public.notification_settings
  where key = 'atelier_email';
  v_subject := 'Consultation ' || left(new.id::text, 8) || ' update: ' ||
    case
      when new.payment_status = 'refunded' then 'refund recorded'
      when new.cancellation_status = 'requested' then 'cancellation requested'
      when new.cancellation_status = 'approved' then 'cancellation approved'
      else 'cancellation declined'
    end;
  v_payload := jsonb_build_object(
    'consultation_id', new.id,
    'request_type', new.request_type,
    'consultation_mode', new.consultation_mode,
    'customer_name', new.customer_name,
    'customer_email', new.customer_email,
    'phone', new.phone,
    'payment_status', new.payment_status,
    'payment_provider', new.payment_provider,
    'payment_currency', new.payment_currency,
    'payment_amount', new.payment_amount,
    'cancellation_status', new.cancellation_status,
    'cancellation_requested_at', new.cancellation_requested_at,
    'cancellation_reason', new.cancellation_reason,
    'cancellation_refund_eligible', new.cancellation_refund_eligible
  );
  insert into public.notification_outbox (recipient, subject, payload)
  values (new.customer_email, v_subject, v_payload);
  if nullif(v_admin_email, '') is not null then
    insert into public.notification_outbox (recipient, subject, payload)
    values (v_admin_email, v_subject, v_payload);
  end if;
  return new;
end;
$$;

drop trigger if exists enqueue_consultation_cancellation_notifications_after_change on public.consultation_requests;
create trigger enqueue_consultation_cancellation_notifications_after_change
after update of cancellation_status, payment_status on public.consultation_requests
for each row execute function public.enqueue_consultation_cancellation_notifications();

alter table public.profiles enable row level security;
alter table public.admin_users enable row level security;
alter table public.store_products enable row level security;
alter table public.cart_items enable row level security;
alter table public.saved_inspiration enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.consultation_requests enable row level security;
alter table public.payment_attempts enable row level security;
alter table public.notification_outbox enable row level security;
alter table public.notification_settings enable row level security;
alter table public.site_settings enable row level security;

drop policy if exists "Customers can view their profile" on public.profiles;
create policy "Customers can view their profile" on public.profiles
for select to authenticated using (id = auth.uid());
drop policy if exists "Customers can update their profile" on public.profiles;
create policy "Customers can update their profile" on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "Anyone can view active products" on public.store_products;
create policy "Anyone can view active products" on public.store_products
for select to anon, authenticated using (is_active or public.is_admin());

drop policy if exists "Customers can manage their cart" on public.cart_items;
create policy "Customers can manage their cart" on public.cart_items
for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "Customers can manage saved inspiration" on public.saved_inspiration;
create policy "Customers can manage saved inspiration" on public.saved_inspiration
for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "Customers and admins can view orders" on public.orders;
create policy "Customers and admins can view orders" on public.orders
for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Customers and admins can view order items" on public.order_items;
create policy "Customers and admins can view order items" on public.order_items
for select to authenticated using (
  exists (
    select 1 from public.orders
    where orders.id = order_items.order_id
      and (orders.user_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists "Customers and admins can view order status history" on public.order_status_history;
create policy "Customers and admins can view order status history" on public.order_status_history
for select to authenticated using (
  exists (
    select 1 from public.orders
    where orders.id = order_status_history.order_id
      and (orders.user_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists "Customers and admins can view their consultation requests" on public.consultation_requests;
create policy "Customers and admins can view their consultation requests" on public.consultation_requests
for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Customers can view their payment attempts" on public.payment_attempts;
create policy "Customers can view their payment attempts" on public.payment_attempts
for select to authenticated using (user_id = auth.uid());

drop policy if exists "Anyone can view the consultation fee" on public.site_settings;
create policy "Anyone can view the consultation fee" on public.site_settings
for select to anon, authenticated using (
  key = 'consultation_fee_ngn'
  or key in ('exchange_rate_usd', 'exchange_rate_eur', 'exchange_rate_gbp')
);

revoke all on public.admin_users from anon, authenticated;
revoke all on public.notification_outbox from public, anon, authenticated;
revoke all on public.notification_settings from public, anon, authenticated;
revoke all on public.site_settings from public, anon, authenticated;
revoke all on function public.create_profile_for_user() from public, anon, authenticated;
revoke all on function public.record_order_status() from public, anon, authenticated;
revoke all on function public.touch_order_updated_at() from public, anon, authenticated;
revoke all on function public.enforce_order_status_transition() from public, anon, authenticated;
revoke all on function public.enqueue_order_notifications() from public, anon, authenticated;
revoke all on function public.enqueue_consultation_notifications() from public, anon, authenticated;
revoke all on function public.enqueue_consultation_cancellation_notifications() from public, anon, authenticated;
revoke all on function public.admin_list_customers() from public, anon;
revoke all on function public.sync_store_products(jsonb) from public, anon;
revoke all on function public.create_order(jsonb, text, text, text) from public, anon;
revoke all on function public.confirm_payment(text, text) from public, anon, authenticated;
revoke all on function public.admin_set_consultation_fee(numeric) from public, anon, authenticated;
revoke all on function public.admin_set_exchange_rates(jsonb) from public, anon, authenticated;
revoke all on function public.admin_set_order_status(uuid, text) from public, anon;
revoke all on function public.admin_set_order_shipping(uuid, text, text, text) from public, anon;
revoke all on function public.request_order_cancellation(uuid, text) from public, anon;
revoke all on function public.request_consultation_cancellation(uuid, text) from public, anon;
revoke all on function public.admin_resolve_order_cancellation(uuid, boolean) from public, anon;
revoke all on function public.admin_resolve_consultation_cancellation(uuid, boolean) from public, anon;
revoke all on function public.admin_mark_order_refunded(uuid) from public, anon;
revoke all on function public.admin_mark_consultation_refunded(uuid) from public, anon;
grant select, update on public.profiles to authenticated;
grant select on public.store_products to anon, authenticated;
grant select, insert, update, delete on public.cart_items to authenticated;
grant select, insert, delete on public.saved_inspiration to authenticated;
grant select on public.orders, public.order_items, public.order_status_history to authenticated;
grant select on public.consultation_requests, public.payment_attempts to authenticated;
grant select on public.site_settings to anon, authenticated, service_role;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.admin_list_customers() to authenticated;
grant execute on function public.sync_store_products(jsonb) to authenticated;
grant execute on function public.create_order(jsonb, text, text, text) to authenticated;
grant execute on function public.confirm_payment(text, text) to service_role;
grant execute on function public.admin_set_consultation_fee(numeric) to authenticated;
grant execute on function public.admin_set_exchange_rates(jsonb) to authenticated;
grant execute on function public.admin_set_order_status(uuid, text) to authenticated;
grant execute on function public.admin_set_order_shipping(uuid, text, text, text) to authenticated;
grant execute on function public.request_order_cancellation(uuid, text) to authenticated;
grant execute on function public.request_consultation_cancellation(uuid, text) to authenticated;
grant execute on function public.admin_resolve_order_cancellation(uuid, boolean) to authenticated;
grant execute on function public.admin_resolve_consultation_cancellation(uuid, boolean) to authenticated;
grant execute on function public.admin_mark_order_refunded(uuid) to authenticated;
grant execute on function public.admin_mark_consultation_refunded(uuid) to authenticated;
