CREATE TABLE public.isa_credits (
  user_id uuid PRIMARY KEY,
  used integer NOT NULL DEFAULT 0,
  day date NOT NULL DEFAULT ((now() AT TIME ZONE 'America/Bogota')::date),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.isa_credits TO authenticated;
GRANT ALL ON public.isa_credits TO service_role;
ALTER TABLE public.isa_credits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own credits read" ON public.isa_credits FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.isa_is_pro(_uid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT is_premium AND (premium_expires_at IS NULL OR premium_expires_at > now()) FROM public.profiles WHERE id = _uid), false)
    OR public.has_role(_uid, 'admin')
$$;

CREATE OR REPLACE FUNCTION public.isa_credit_status() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _today date := (now() AT TIME ZONE 'America/Bogota')::date; _used int := 0; _pro boolean;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  _pro := public.isa_is_pro(_uid);
  SELECT CASE WHEN day = _today THEN used ELSE 0 END INTO _used FROM public.isa_credits WHERE user_id = _uid;
  RETURN jsonb_build_object('pro', _pro, 'limit', 20, 'remaining', GREATEST(20 - COALESCE(_used,0), 0));
END $$;

CREATE OR REPLACE FUNCTION public.isa_spend_credits(_cost integer) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _today date := (now() AT TIME ZONE 'America/Bogota')::date; _used int;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF _cost < 1 OR _cost > 10 THEN RAISE EXCEPTION 'invalid cost'; END IF;
  IF public.isa_is_pro(_uid) THEN RETURN jsonb_build_object('ok', true, 'pro', true, 'remaining', 20); END IF;
  INSERT INTO public.isa_credits(user_id, used, day) VALUES (_uid, 0, _today) ON CONFLICT (user_id) DO NOTHING;
  SELECT CASE WHEN day = _today THEN used ELSE 0 END INTO _used FROM public.isa_credits WHERE user_id = _uid FOR UPDATE;
  IF _used + _cost > 20 THEN RETURN jsonb_build_object('ok', false, 'pro', false, 'remaining', GREATEST(20 - _used, 0)); END IF;
  UPDATE public.isa_credits SET used = _used + _cost, day = _today, updated_at = now() WHERE user_id = _uid;
  RETURN jsonb_build_object('ok', true, 'pro', false, 'remaining', 20 - _used - _cost);
END $$;
REVOKE ALL ON FUNCTION public.isa_credit_status() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.isa_spend_credits(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.isa_credit_status() TO authenticated;
GRANT EXECUTE ON FUNCTION public.isa_spend_credits(integer) TO authenticated;