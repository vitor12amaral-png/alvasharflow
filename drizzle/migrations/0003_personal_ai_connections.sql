CREATE TABLE public.personal_ai_connections (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 provider text NOT NULL CHECK (provider IN ('gpt','claude')),
 encrypted_key text NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (user_id, provider)
);
GRANT ALL ON public.personal_ai_connections TO service_role;
ALTER TABLE public.personal_ai_connections ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.personal_ai_connections IS 'Encrypted personal provider credentials. No browser access; server verifies caller and scopes by user_id.';