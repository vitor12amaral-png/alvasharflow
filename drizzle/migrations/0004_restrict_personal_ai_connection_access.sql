REVOKE ALL ON public.personal_ai_connections FROM anon, authenticated, PUBLIC;
GRANT ALL ON public.personal_ai_connections TO service_role;