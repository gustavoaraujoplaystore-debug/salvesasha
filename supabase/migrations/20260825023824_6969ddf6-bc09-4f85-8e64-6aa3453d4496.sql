GRANT SELECT ON public.pedidos TO authenticated;

CREATE POLICY "Users see their own orders"
ON public.pedidos
FOR SELECT
TO authenticated
USING (lower(email) = lower((SELECT auth.jwt() ->> 'email')));