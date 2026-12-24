# Client portal: setup and launch

Order flow: choose a service, create an account, place the order, upload documents, pay by card, follow the
order and download the finished documents at `/portal`. Staff work at `/admin`.

## Before testing the preview

1. **Supabase, SQL Editor:** run `supabase/migrations/20261224060000_customer_portal.sql`. It only adds things, so the
   current site keeps working.
2. **Netlify, Environment variables:** add these for the *Deploy Previews* context, then redeploy the preview.
   - `SUPABASE_SERVICE_ROLE_KEY` (Supabase, Project Settings, API keys)
   - `STRIPE_SECRET_KEY`: the **test** key, starting `sk_test_`
3. **Supabase, Authentication, URL Configuration, Redirect URLs:** add
   - `https://ecomifyusa.com/**`
   - `https://deploy-preview-*--ecomifyusa.netlify.app/**`

Test card: `4242 4242 4242 4242`, any future date, any CVC. The preview uses the real database, so delete test orders later.

## Going live, in this order

1. **Netlify, Production context:** add `SUPABASE_SERVICE_ROLE_KEY`, the **live** `STRIPE_SECRET_KEY` and
   `STRIPE_WEBHOOK_SECRET`.
2. **Stripe, Webhooks:** add the endpoint `https://ecomifyusa.com/api/stripe/webhook` with the events
   `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `charge.refunded`. Its signing secret
   is `STRIPE_WEBHOOK_SECRET`.
3. **Supabase, Authentication, Emails:** connect your own SMTP (Resend works). The built-in sender only allows a few
   emails per hour, so sign-ups would stall.
4. Merge the pull request and wait for the Netlify deploy to finish.
5. **Supabase, SQL Editor:** run `supabase/migrations/20261224070000_access_rules.sql` straight after. Do not skip this.
6. **salestaxusllc.com:** at the domain provider, point its redirect to `https://ecomifyusa.com/salestax`.
7. Optional: `RESEND_API_KEY` turns on order emails to you and to clients.

## Changing things later

- Prices, questions and required documents: `src/lib/catalog.ts`
- State formation fees: `src/lib/formationStates.ts`
- State renewal dates and fees: `src/lib/annualReports.ts` (check every January, clients pay these amounts)
- Review ratings and quotes: `src/lib/reviews.ts`
