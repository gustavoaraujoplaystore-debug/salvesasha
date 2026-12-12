CREATE TABLE public.envios_ebook (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  pedido_id uuid NOT NULL REFERENCES public.pedidos(id),
  email text NOT NULL,
  nome text,
  pago_em timestamptz NOT NULL,
  enviar_em timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'agendado',
  enviado_em timestamptz,
  tentativas integer NOT NULL DEFAULT 0,
  erro text
);

CREATE UNIQUE INDEX envios_ebook_email_unico ON public.envios_ebook (lower(email));
CREATE INDEX envios_ebook_pedido_idx ON public.envios_ebook (pedido_id);
CREATE INDEX envios_ebook_pendentes_idx ON public.envios_ebook (status, enviar_em);

GRANT SELECT ON public.envios_ebook TO authenticated;
GRANT ALL ON public.envios_ebook TO service_role;

ALTER TABLE public.envios_ebook ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins veem envios do ebook" ON public.envios_ebook
  FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "Service role gere envios do ebook" ON public.envios_ebook
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE TRIGGER envios_ebook_updated_at BEFORE UPDATE ON public.envios_ebook
  FOR EACH ROW EXECUTE FUNCTION public.atualizar_updated_at();