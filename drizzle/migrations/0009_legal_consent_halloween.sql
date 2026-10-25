CREATE TABLE public.legal_consents (user_id uuid PRIMARY KEY, terms_version text NOT NULL, privacy_version text NOT NULL, accepted_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.legal_consents TO authenticated;
GRANT ALL ON public.legal_consents TO service_role;
ALTER TABLE public.legal_consents ENABLE ROW LEVEL SECURITY;
CREATE POLICY consent_read_own ON public.legal_consents FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE FUNCTION public.record_signup_consent() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$ BEGIN
IF NEW.raw_user_meta_data->>'legal_accepted' IS DISTINCT FROM 'true' OR NEW.raw_user_meta_data->>'terms_version' IS DISTINCT FROM '2026-10-25' OR NEW.raw_user_meta_data->>'privacy_version' IS DISTINCT FROM '2026-10-25' THEN RAISE EXCEPTION 'Acceptance of current terms and privacy policy is required'; END IF;
INSERT INTO public.legal_consents(user_id,terms_version,privacy_version) VALUES (NEW.id,'2026-10-25','2026-10-25'); RETURN NEW; END; $$;
REVOKE ALL ON FUNCTION public.record_signup_consent() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER isahaven_signup_consent AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.record_signup_consent();
CREATE TABLE public.seasonal_requests (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, kind text NOT NULL CHECK (kind IN ('costume','greeting')), title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 80), description text NOT NULL CHECK (char_length(description) BETWEEN 10 AND 2000), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,kind));
GRANT SELECT, INSERT, UPDATE ON public.seasonal_requests TO authenticated;
GRANT ALL ON public.seasonal_requests TO service_role;
ALTER TABLE public.seasonal_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY seasonal_own_read ON public.seasonal_requests FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY seasonal_own_insert ON public.seasonal_requests FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY seasonal_own_update ON public.seasonal_requests FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY seasonal_admin_read ON public.seasonal_requests FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));