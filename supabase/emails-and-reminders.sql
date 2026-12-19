-- Bukola Crystals: friendlier customer emails + reminder emails.
-- Run this once in the Supabase SQL Editor. It is safe to run again.
--
-- Before running: Database -> Extensions -> enable "pg_cron".
-- The reminders are queued into notification_outbox, and your existing
-- Database Webhook (INSERT on notification_outbox -> send-notifications) sends them.

-- 1. Settings used inside emails ------------------------------------------------
-- Change site_url to your real domain when you go live (no slash at the end):
--   update public.notification_settings set value = 'https://yourdomain.com' where key = 'site_url';
insert into public.notification_settings (key, value)
values ('site_url', 'https://bukola-crystal.gteee27.workers.dev')
on conflict (key) do nothing;

-- 2. Remember which reminders were already queued (so nobody gets the same one twice)
create table if not exists public.notification_reminders (
  kind text not null,
  ref_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (kind, ref_id)
);
alter table public.notification_reminders enable row level security;
revoke all on public.notification_reminders from public, anon, authenticated;

-- 3. Friendlier order emails (payment confirmed, accepted, shipped, delivered, cancellation)
-- The customer gets a plain-language message; the atelier gets the same details without it.
create or replace function public.enqueue_order_notifications()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_admin_email text;
  v_site text;
  v_short text;
  v_headline text;
  v_message text;
  v_payload jsonb;
begin
  if new.payment_status <> 'paid' then
    return new;
  end if;
  select value into v_admin_email from public.notification_settings where key = 'atelier_email';
  select value into v_site from public.notification_settings where key = 'site_url';
  if tg_op = 'UPDATE'
    and new.status is not distinct from old.status
    and new.tracking_number is not distinct from old.tracking_number
    and new.payment_status is not distinct from old.payment_status
    and new.cancellation_status is not distinct from old.cancellation_status then
    return new;
  end if;

  v_short := upper(left(new.id::text, 8));
  if new.cancellation_status = 'requested' then
    v_headline := 'We received your cancellation request';
    v_message := 'The atelier will review your request and email you the outcome.';
  elsif new.cancellation_status = 'approved' then
    v_headline := 'Your cancellation was approved';
    v_message := 'The atelier will arrange your refund and let you know once it has been issued.';
  elsif new.cancellation_status = 'declined' then
    v_headline := 'Your cancellation request was declined';
    v_message := 'Your order continues as normal. Reply to this email if you have questions.';
  elsif new.status = 'payment_confirmed' then
    v_headline := 'Payment confirmed. Thank you!';
    v_message := 'We have received your payment. The atelier will review your order and confirm it shortly.';
  elsif new.status = 'received' then
    v_headline := 'Your order has been accepted';
    v_message := 'The atelier has accepted your order and is preparing it.';
  elsif new.status = 'shipped' then
    v_headline := 'Your order is on its way';
    v_message := 'Your order has been shipped. You can follow it with the courier details below.';
  elsif new.status = 'delivered' then
    v_headline := 'Your order has been delivered';
    v_message := 'We hope you love it. Thank you for choosing Bukola Crystals.';
  elsif new.status = 'cancelled' then
    v_headline := 'Your order was cancelled';
    v_message := 'If you paid, the atelier will be in touch about your refund.';
  else
    v_headline := 'An update on your order';
    v_message := 'There is an update on your order.';
  end if;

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
  values (
    new.customer_email,
    v_headline || ' (order ' || v_short || ')',
    v_payload || jsonb_build_object(
      'message', v_message,
      'action_url', case when nullif(v_site, '') is not null then rtrim(v_site, '/') || '/account.html' end,
      'action_label', 'View my order'
    )
  );
  if nullif(v_admin_email, '') is not null then
    insert into public.notification_outbox (recipient, subject, payload)
    values (v_admin_email, 'Order ' || v_short || ': ' || v_headline, v_payload);
  end if;
  return new;
end;
$$;

-- 4. Friendlier "consultation paid" email
create or replace function public.enqueue_consultation_notifications()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_admin_email text;
  v_site text;
  v_payload jsonb;
begin
  if new.payment_status <> 'paid' or old.payment_status = 'paid' then
    return new;
  end if;
  select value into v_admin_email from public.notification_settings where key = 'atelier_email';
  select value into v_site from public.notification_settings where key = 'site_url';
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
  values (
    new.customer_email,
    'Consultation payment confirmed. Thank you!',
    v_payload || jsonb_build_object(
      'message', 'We have received your consultation payment. The atelier will contact you to confirm your appointment.',
      'action_url', case when nullif(v_site, '') is not null then rtrim(v_site, '/') || '/account.html' end,
      'action_label', 'View my account'
    )
  );
  if nullif(v_admin_email, '') is not null then
    insert into public.notification_outbox (recipient, subject, payload)
    values (v_admin_email, 'Paid consultation request: ' || new.request_type, v_payload);
  end if;
  return new;
end;
$$;

-- 5. Reminder emails -------------------------------------------------------------
--   a) unfinished order (unpaid 2 hours to 3 days after it was started)
--   b) unfinished consultation booking (same window)
--   c) consultation reminder the day before the preferred date (sent between 9am and 8pm Lagos time)
-- Each reminder is sent once per order or consultation.
create or replace function public.enqueue_reminder_notifications()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_admin_email text;
  v_site text;
  v_total integer := 0;
  v_rows integer;
  v_lagos_now timestamp := now() at time zone 'Africa/Lagos';
  r record;
begin
  select value into v_admin_email from public.notification_settings where key = 'atelier_email';
  select value into v_site from public.notification_settings where key = 'site_url';
  v_site := rtrim(coalesce(v_site, ''), '/');

  -- a) unfinished orders
  for r in
    select o.id, o.customer_name, o.customer_email, o.subtotal,
      coalesce((
        select jsonb_agg(jsonb_build_object('name', i.product_name, 'quantity', i.quantity, 'line_total_ngn', i.line_total) order by i.id)
        from public.order_items i where i.order_id = o.id
      ), '[]'::jsonb) as items
    from public.orders o
    where o.payment_status = 'pending'
      and o.status = 'placed'
      and o.cancellation_status = 'none'
      and o.created_at < now() - interval '2 hours'
      and o.created_at > now() - interval '3 days'
      and o.customer_email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
      and not exists (select 1 from public.notification_reminders n where n.kind = 'order_unpaid' and n.ref_id = o.id)
  loop
    insert into public.notification_reminders (kind, ref_id) values ('order_unpaid', r.id) on conflict do nothing;
    get diagnostics v_rows = row_count;
    if v_rows > 0 then
      insert into public.notification_outbox (recipient, subject, payload)
      values (r.customer_email, 'Your Bukola Crystals order is waiting', jsonb_build_object(
        'message', 'Hi ' || split_part(coalesce(r.customer_name, 'there'), ' ', 1) || ', you started an order but did not finish paying. Your pieces are saved in your bag. Complete your payment whenever you are ready.',
        'items', r.items,
        'subtotal_ngn', r.subtotal,
        'action_url', case when v_site <> '' then v_site || '/account.html#cart-section' end,
        'action_label', 'Finish my order'
      ));
      v_total := v_total + 1;
    end if;
  end loop;

  -- b) unfinished consultation bookings
  for r in
    select c.id, c.customer_name, c.customer_email, c.request_type, c.preferred_date
    from public.consultation_requests c
    where c.payment_status = 'pending'
      and c.status = 'awaiting_payment'
      and c.created_at < now() - interval '2 hours'
      and c.created_at > now() - interval '3 days'
      and c.customer_email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
      and not exists (select 1 from public.notification_reminders n where n.kind = 'consultation_unpaid' and n.ref_id = c.id)
  loop
    insert into public.notification_reminders (kind, ref_id) values ('consultation_unpaid', r.id) on conflict do nothing;
    get diagnostics v_rows = row_count;
    if v_rows > 0 then
      insert into public.notification_outbox (recipient, subject, payload)
      values (r.customer_email, 'Finish booking your consultation', jsonb_build_object(
        'message', 'Hi ' || split_part(coalesce(r.customer_name, 'there'), ' ', 1) || ', your consultation request is not confirmed yet because the fee has not been paid. Book again to secure your slot.',
        'request_type', r.request_type,
        'preferred_date', r.preferred_date,
        'action_url', case when v_site <> '' then v_site || '/book.html' end,
        'action_label', 'Book my consultation'
      ));
      v_total := v_total + 1;
    end if;
  end loop;

  -- c) consultation tomorrow (customer and atelier both get it)
  if extract(hour from v_lagos_now) between 9 and 20 then
    for r in
      select c.id, c.customer_name, c.customer_email, c.request_type, c.consultation_mode, c.preferred_date, c.preferred_time, c.phone
      from public.consultation_requests c
      where c.payment_status = 'paid'
        and c.status in ('requested', 'scheduled')
        and c.cancellation_status in ('none', 'declined')
        and c.preferred_date = v_lagos_now::date + 1
        and not exists (select 1 from public.notification_reminders n where n.kind = 'consultation_tomorrow' and n.ref_id = c.id)
    loop
      insert into public.notification_reminders (kind, ref_id) values ('consultation_tomorrow', r.id) on conflict do nothing;
      get diagnostics v_rows = row_count;
      if v_rows > 0 then
        if r.customer_email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
          insert into public.notification_outbox (recipient, subject, payload)
          values (r.customer_email, 'Reminder: your consultation is tomorrow', jsonb_build_object(
            'message', 'Hi ' || split_part(coalesce(r.customer_name, 'there'), ' ', 1) || ', this is a reminder that your Bukola Crystals consultation is tomorrow. If you need to change anything, please reply to this email.',
            'request_type', r.request_type,
            'consultation_mode', r.consultation_mode,
            'preferred_date', r.preferred_date,
            'preferred_time', r.preferred_time
          ));
          v_total := v_total + 1;
        end if;
        if nullif(v_admin_email, '') is not null then
          insert into public.notification_outbox (recipient, subject, payload)
          values (v_admin_email, 'Consultation tomorrow: ' || coalesce(r.customer_name, 'customer'), jsonb_build_object(
            'customer_name', r.customer_name,
            'customer_email', r.customer_email,
            'phone', r.phone,
            'request_type', r.request_type,
            'consultation_mode', r.consultation_mode,
            'preferred_date', r.preferred_date,
            'preferred_time', r.preferred_time
          ));
        end if;
      end if;
    end loop;
  end if;

  return v_total;
end;
$$;

-- Only the database itself (cron) may run the reminder function, never website visitors.
revoke all on function public.enqueue_reminder_notifications() from public, anon, authenticated;
revoke all on function public.enqueue_order_notifications() from public, anon, authenticated;
revoke all on function public.enqueue_consultation_notifications() from public, anon, authenticated;

-- 6. Run it every hour at 15 minutes past (requires the pg_cron extension)
select cron.schedule('bukola-reminders', '15 * * * *', $$select public.enqueue_reminder_notifications();$$);

-- To test right away: select public.enqueue_reminder_notifications();
-- To stop the reminders:  select cron.unschedule('bukola-reminders');
