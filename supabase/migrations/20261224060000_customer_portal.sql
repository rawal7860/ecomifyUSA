-- Customer portal: order details, documents and client companies.
-- Additive only. Safe to run while the current site is live.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS service_id TEXT,
  ADD COLUMN IF NOT EXISTS details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS client_message TEXT,
  ADD COLUMN IF NOT EXISTS stripe_session_id TEXT,
  ADD COLUMN IF NOT EXISTS stripe_payment_intent TEXT,
  ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_service_type_check;
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_payment_status_check;
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
-- NOT VALID: existing rows are left alone, new and changed rows are checked.
ALTER TABLE public.orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending', 'action_required', 'processing', 'completed', 'cancelled')) NOT VALID;
ALTER TABLE public.orders ADD CONSTRAINT orders_payment_status_check
  CHECK (payment_status IN ('quote', 'unpaid', 'paid', 'refunded')) NOT VALID;

CREATE INDEX IF NOT EXISTS orders_payment_intent_idx ON public.orders (stripe_payment_intent);

CREATE TABLE IF NOT EXISTS public.order_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  -- 'client' = uploaded by the customer, 'delivered' = finished work from ecomifyUSA
  kind TEXT NOT NULL CHECK (kind IN ('client', 'delivered')),
  label TEXT NOT NULL,
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL DEFAULT '',
  size_bytes BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS order_documents_order_idx ON public.order_documents (order_id);
CREATE INDEX IF NOT EXISTS order_documents_user_idx ON public.order_documents (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  state_code TEXT NOT NULL CHECK (char_length(state_code) = 2),
  entity_type TEXT NOT NULL DEFAULT 'LLC',
  formed_on DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS companies_user_idx ON public.companies (user_id);

ALTER TABLE public.order_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;

-- Customers can read their own documents list. Rows are only written by the server.
DROP POLICY IF EXISTS "Clients read own documents" ON public.order_documents;
CREATE POLICY "Clients read own documents" ON public.order_documents
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Clients manage own companies" ON public.companies;
CREATE POLICY "Clients manage own companies" ON public.companies
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

REVOKE ALL ON public.order_documents, public.companies FROM anon;
REVOKE ALL ON public.order_documents FROM authenticated;
GRANT SELECT ON public.order_documents TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.companies TO authenticated;
GRANT ALL ON public.order_documents, public.companies TO service_role;

-- Private file storage. Files are only reachable through short-lived links made by the server.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('client-documents', 'client-documents', FALSE, 15728640, ARRAY[
  'application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv', 'application/zip', 'application/x-zip-compressed'
])
ON CONFLICT (id) DO UPDATE SET
  public = FALSE,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
