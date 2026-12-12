ALTER TABLE public.pedidos DROP CONSTRAINT pedidos_produto_check;
ALTER TABLE public.pedidos ADD CONSTRAINT pedidos_produto_check CHECK (produto = ANY (ARRAY['21dias','oracao30','bonus7','diario','doacao','gorjeta']));
