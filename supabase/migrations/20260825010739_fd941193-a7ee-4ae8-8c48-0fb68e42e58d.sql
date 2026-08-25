ALTER TABLE public.pedidos
    ADD COLUMN IF NOT EXISTS upsell text,
    ADD COLUMN IF NOT EXISTS gateway_session_id text,
    ADD COLUMN IF NOT EXISTS gateway_link text,
    ADD COLUMN IF NOT EXISTS pago_em timestamptz;

ALTER TABLE public.pedidos DROP CONSTRAINT IF EXISTS pedidos_upsell_check;
ALTER TABLE public.pedidos ADD CONSTRAINT pedidos_upsell_check
    CHECK (upsell IS NULL OR upsell IN ('oracao30', 'diario'));
