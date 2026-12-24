-- Row access rules for orders, profiles and the sales tax portal.
-- Run together with the release of the customer portal: the server code in that
-- release uses SUPABASE_SERVICE_ROLE_KEY, which these rules rely on.

-- Remove every earlier policy on these tables, whatever it was called.
DO $$
DECLARE p RECORD;
BEGIN
  FOR p IN
    SELECT policyname, tablename FROM pg_policies
    WHERE schemaname = 'public' AND tablename IN (
      'orders', 'profiles', 'salestax_clients', 'salestax_registrations',
      'salestax_filings', 'salestax_reminders')
  LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, p.tablename);
  END LOOP;
END $$;

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salestax_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salestax_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salestax_filings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salestax_reminders ENABLE ROW LEVEL SECURITY;

-- Orders: customers read their own. Creating and changing orders happens on the server.
CREATE POLICY "Clients read own orders" ON public.orders
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users read own profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Sales tax portal: customers read their own records only.
CREATE POLICY "Clients read own sales tax profile" ON public.salestax_clients
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Clients read own registrations" ON public.salestax_registrations
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.salestax_clients c WHERE c.id = client_id AND c.user_id = auth.uid()));
CREATE POLICY "Clients read own filings" ON public.salestax_filings
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.salestax_clients c WHERE c.id = client_id AND c.user_id = auth.uid()));

REVOKE ALL ON public.orders, public.profiles, public.salestax_clients, public.salestax_registrations,
  public.salestax_filings, public.salestax_reminders FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.orders, public.salestax_clients,
  public.salestax_registrations, public.salestax_filings, public.salestax_reminders FROM authenticated;
GRANT ALL ON public.orders, public.profiles, public.salestax_clients, public.salestax_registrations,
  public.salestax_filings, public.salestax_reminders TO service_role;
