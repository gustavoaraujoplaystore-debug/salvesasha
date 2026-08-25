-- Tabela de pedidos
CREATE TABLE public.pedidos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    email text NOT NULL,
    nome text,
    produto text NOT NULL,
    preco_principal integer NOT NULL,
    contribuicao integer NOT NULL DEFAULT 0,
    total integer NOT NULL,
    metodo text NOT NULL,
    status text NOT NULL DEFAULT 'pending',
    provider_payment_id text,
    utm_source text,
    utm_medium text,
    utm_campaign text,
    utm_content text,
    utm_term text,
    raw_payload jsonb,
    CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),
    CHECK (metodo IN ('stripe', 'mercadopago')),
    CHECK (produto IN ('21dias', 'oracao30', 'bonus7', 'diario'))
);

GRANT ALL ON public.pedidos TO service_role;

ALTER TABLE public.pedidos ENABLE ROW LEVEL SECURITY;

-- Apenas o service role pode mexer em pedidos; nenhum acesso direto de anon/authenticated.
CREATE POLICY "Service role manages pedidos" ON public.pedidos
    TO service_role
    USING (true)
    WITH CHECK (true);


-- Tabela de acessos liberados (ligada ao e-mail da compra, depois vinculado à conta)
CREATE TABLE public.acessos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at timestamptz NOT NULL DEFAULT now(),
    email text NOT NULL,
    produto text NOT NULL,
    pedido_id uuid REFERENCES public.pedidos(id) ON DELETE CASCADE,
    UNIQUE (email, produto),
    CHECK (produto IN ('21dias', 'oracao30', 'bonus7', 'diario'))
);

GRANT SELECT ON public.acessos TO authenticated;
GRANT ALL ON public.acessos TO service_role;

ALTER TABLE public.acessos ENABLE ROW LEVEL SECURITY;

-- Usuário autenticado vê apenas os acessos do seu próprio e-mail.
CREATE POLICY "Users see their own access" ON public.acessos
    FOR SELECT
    TO authenticated
    USING (email = (select auth.jwt() ->> 'email'));


-- Tabela de progresso por usuário
CREATE TABLE public.progresso (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    produto text NOT NULL,
    dias integer[] NOT NULL DEFAULT '{}',
    UNIQUE (user_id, produto),
    CHECK (produto IN ('21dias', 'oracao30', 'bonus7', 'diario'))
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.progresso TO authenticated;
GRANT ALL ON public.progresso TO service_role;

ALTER TABLE public.progresso ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own progress" ON public.progresso
    TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());


-- Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION public.atualizar_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER pedidos_updated_at
    BEFORE UPDATE ON public.pedidos
    FOR EACH ROW
    EXECUTE FUNCTION public.atualizar_updated_at();

CREATE TRIGGER progresso_updated_at
    BEFORE UPDATE ON public.progresso
    FOR EACH ROW
    EXECUTE FUNCTION public.atualizar_updated_at();
