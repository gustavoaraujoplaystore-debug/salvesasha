-- acessos: leitura própria apenas; escrita só pelo servidor (service_role)
REVOKE INSERT, UPDATE, DELETE ON public.acessos FROM authenticated;
REVOKE ALL ON public.acessos FROM anon;
GRANT SELECT ON public.acessos TO authenticated;
GRANT ALL ON public.acessos TO service_role;

-- pedidos: cliente só lê (política já limita ao próprio e-mail)
REVOKE INSERT, UPDATE, DELETE ON public.pedidos FROM authenticated;
REVOKE ALL ON public.pedidos FROM anon;

-- progresso: user_id nunca pode ser informado por quem chama
ALTER TABLE public.progresso ALTER COLUMN user_id SET DEFAULT auth.uid();
REVOKE ALL ON public.progresso FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.progresso TO authenticated;
GRANT ALL ON public.progresso TO service_role;