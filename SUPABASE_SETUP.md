# Supabase setup

The storefront's local preview works without Supabase. Online accounts, shared carts, consultation requests, orders, payments, and delivery tracking require a configured Supabase project.

## Configure Supabase

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the project's SQL Editor. It is safe to rerun to apply the included updates.
3. In `config.js`, set `supabase.url` and `supabase.publishableKey` using the project's browser-safe URL and publishable (or legacy anon) key. Never put a `service_role` key in this file.
4. Enable email/password sign-in in Supabase Authentication and add the published site's account page to the allowed redirect URLs. Require email confirmation so payment requests use a confirmed address.
5. Register the atelier admin through the account page. Grant the registered user admin access in the SQL Editor, replacing the example email:

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where lower(email) = lower('admin@example.com')
   on conflict (user_id) do nothing;
   ```

6. Publish the site. The studio dashboard syncs priced products to Supabase before customers can order them. Product prices entered in another supported currency are converted to NGN using the studio's exchange rates.

Admins can view online customer accounts in the **Registered customers** section of the studio dashboard's **Orders** tab after signing in with the Supabase admin account. The list is returned by an admin-only database function; no Supabase dashboard access or service-role key is needed.

## Protect account forms with CAPTCHA

The online customer sign-up and sign-in forms, plus the studio admin sign-in, support Cloudflare Turnstile.

1. Create a Turnstile widget in Cloudflare and allow the published hostname `bukola-crystal.netlify.app` (and any custom domain used for the site).
2. Copy the widget's **Site Key** into `config.js` as `supabase.turnstileSiteKey`. The site key is public; publish the updated site after adding it.
3. In Supabase, open **Authentication → Bot and Abuse Protection**, enable CAPTCHA protection, choose **Turnstile**, and enter the widget's **Secret Key**. Keep the secret in Supabase; never put it in `config.js`.

Test on the published HTTPS site, or serve the project locally over HTTP and add that hostname to the Turnstile widget. A `file://` page is not a valid Turnstile hostname.

## Configure checkout

The Edge Functions use Deno and the Supabase CLI. From the repository directory:

```text
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy exchange-rates
supabase functions deploy create-payment
supabase functions deploy flutterwave-webhook
supabase functions deploy paystack-webhook
```

Set these Edge Function secrets in the Supabase dashboard or with `supabase secrets set`:

- `FLUTTERWAVE_SECRET_KEY`
- `FLUTTERWAVE_WEBHOOK_SECRET_HASH`
- `PAYSTACK_SECRET_KEY`
- `PAYSTACK_WEBHOOK_SECRET`
- `SITE_URL` (the published site's origin, for example `https://example.com`)

Supabase supplies its URL and service keys to Edge Functions at runtime. Keep all secret keys server-side; never add them to `config.js`.

If checkout fails, check **Edge Functions → create-payment → Logs** in the Supabase dashboard. Confirm that `create-payment` is deployed and that the secret for the selected provider is set. After the latest storefront is published, the checkout message also shows the function's returned error.

In Flutterwave, configure the webhook URL as `https://YOUR_PROJECT_REF.supabase.co/functions/v1/flutterwave-webhook`, subscribe to successful charge events, and use the webhook secret hash configured above. Test checkout and webhook delivery with Flutterwave test credentials before switching to live credentials.

For Paystack, configure the webhook URL as `https://YOUR_PROJECT_REF.supabase.co/functions/v1/paystack-webhook` and subscribe to successful charge events. The webhook verifies the signature and checks the transaction with Paystack before confirming the order. Paystack checkout is currently restricted to NGN. Test with Paystack test credentials before using live credentials.

Wise is shown as unavailable until the atelier has Wise Platform access and its supported payment/receive flow has been configured. Do not enter Wise credentials in the storefront.

Confirm with Flutterwave that your account can accept EUR, USD, and GBP. If Flutterwave declines a selected currency, checkout reports the error and the customer can choose NGN instead.

The studio admin sets daily exchange rates from **Orders → Daily exchange rates**. Enter the number of NGN equal to one USD, EUR, and GBP; all three rates must be saved together. Rates expire at midnight Lagos time. Until today's rates are saved, the storefront keeps NGN available and disables foreign currencies. Customers should reload the site after rates are updated.

The admin rate editor uses the `admin_set_exchange_rates` database function added by `supabase/schema.sql`. Run the updated schema in the Supabase SQL Editor before using the editor. The `exchange-rates` Edge Function reads today's rates, and `create-payment` refuses foreign-currency checkout if that currency's rate is missing or stale.

## Notifications and account behavior

Paid consultations, payment confirmations, cancellation requests/resolutions, refunds, and order/tracking updates are queued in `notification_outbox` for the customer and the configured atelier email (currently `geeteee420@gmail.com`). **Email delivery is not active yet:** an email provider and sender function have not been selected or configured. Until that is done, requests and statuses are visible in the customer's online account and in the studio's online order dashboard; queued email messages remain pending.

Customers must sign in to a confirmed online account before requesting a paid consultation or placing an order. They can use **Forgot password?** on the online sign-in form to request a reset email; configure the account page as an allowed redirect URL in Supabase Authentication. Their online profile stores contact details, a saved delivery address (street, landmark, city, state/region, postcode, and country), and optional measurements. Checkout pre-fills these address fields, and order history keeps the submitted address together. Product images appear in the bag and order history. Customers can choose an in-person meeting at the Lagos atelier or a video consultation. The consultation fee defaults to NGN 15,000 and can be changed by an admin in the online order dashboard. The current fee is converted to the selected supported currency at checkout. Custom-design reference photos are not uploaded with the request; customers can email them to the atelier after payment.

Orders can be paid through Flutterwave or Paystack. A verified provider webhook confirms payment, records the transaction, clears the customer's online cart, and updates order history. Studio admins accept paid orders, enter courier and tracking details to mark them shipped, and confirm delivery. Customers can see payment and tracking updates in their online account.

Customers can request cancellation from their online account. Requests made within 24 hours of payment are eligible for a full refund; later requests are non-refundable. An admin must review each request. When an eligible request is approved, issue the refund manually in the original payment provider, then use **Mark refund processed** in the admin dashboard. The dashboard does not initiate refunds automatically.

In the product editor, accessories default to **Ready to ship** and designs default to **Made to order**. Admins can change this per product; the selected fulfilment label is shown on the storefront, in the bag, and in order details.

Existing browser-only preview accounts and saved inspiration remain local to the device and do not migrate into Supabase. On the account page, selecting “Remember me” keeps the customer signed in on that device after the browser is closed. Leaving it unchecked limits the session to the current browser session.

## Secure publishing (no GitHub token in the browser)

1. Create a GitHub fine-grained token for **only** this repository with **Contents: read and write**, set to expire.
2. Deploy the function and set its secrets:

   ```text
   supabase functions deploy publish-site
   supabase secrets set GITHUB_TOKEN=github_pat_xxx GITHUB_REPO=GT-Hub27/Bukola-Crystal GITHUB_BRANCH=main
   ```

   `SITE_URL` must already be set (your live site address, no trailing slash).
3. Open the admin page, sign in to the admin account, then choose **Use secure server publishing**. The function checks that you are in `admin_users`, and only lets the dashboard write `site-content.json` and files in `assets/`.
4. Large videos: very big uploads may exceed the function's request limit. If one fails, upload a smaller file or use the token option for that publish.

## Order and consultation emails

Emails are queued in `notification_outbox`. The `send-notifications` function sends them through Resend.

1. Create a Resend account, verify your sending domain, and create an API key.
2. Deploy and set secrets:

   ```text
   supabase functions deploy send-notifications --no-verify-jwt
   supabase secrets set RESEND_API_KEY=re_xxx EMAIL_FROM="Bukola Crystals <orders@yourdomain.com>" NOTIFY_SECRET=choose-a-long-random-string
   ```
3. In the Supabase dashboard open **Integrations → Database Webhooks**, create a webhook on table `notification_outbox`, event **Insert**, type **Supabase Edge Functions**, function `send-notifications`, and add the HTTP header `x-notify-secret` with the same value as `NOTIFY_SECRET`.
4. Test with a small paid order. Rows that could not be sent are marked `failed` in `notification_outbox`.
