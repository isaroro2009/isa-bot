CREATE TABLE public.raffles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  prize text NOT NULL,
  ticket_cost integer NOT NULL DEFAULT 20,
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'open',
  winner_user_id uuid,
  winner_ticket integer,
  drawn_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.raffles TO authenticated;
GRANT ALL ON public.raffles TO service_role;
ALTER TABLE public.raffles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "raffles readable" ON public.raffles FOR SELECT TO authenticated USING (true);

CREATE TABLE public.raffle_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  raffle_id uuid NOT NULL REFERENCES public.raffles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  ticket_number integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (raffle_id, ticket_number)
);
GRANT SELECT ON public.raffle_tickets TO authenticated;
GRANT ALL ON public.raffle_tickets TO service_role;
ALTER TABLE public.raffle_tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own tickets" ON public.raffle_tickets FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.raffle_total(_raffle uuid)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COUNT(*)::int FROM public.raffle_tickets WHERE raffle_id = _raffle
$$;

CREATE OR REPLACE FUNCTION public.buy_raffle_tickets(_raffle uuid, _qty integer)
RETURNS TABLE(balance integer, tickets integer[])
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _r public.raffles; _bal int; _cost int; _next int; _nums int[] := '{}'; i int;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF _qty IS NULL OR _qty < 1 OR _qty > 10 THEN RAISE EXCEPTION 'invalid_qty'; END IF;
  SELECT * INTO _r FROM public.raffles WHERE id = _raffle FOR UPDATE;
  IF _r.id IS NULL OR _r.status <> 'open' OR _r.ends_at < now() THEN RAISE EXCEPTION 'raffle_closed'; END IF;
  PERFORM public.ibc_ensure_wallet();
  SELECT w.balance INTO _bal FROM public.ibc_wallets w WHERE w.user_id = _uid FOR UPDATE;
  _cost := _r.ticket_cost * _qty;
  IF _bal < _cost THEN RAISE EXCEPTION 'insufficient_funds'; END IF;
  SELECT COALESCE(MAX(ticket_number), 0) INTO _next FROM public.raffle_tickets WHERE raffle_id = _raffle;
  FOR i IN 1.._qty LOOP
    _next := _next + 1;
    INSERT INTO public.raffle_tickets(raffle_id, user_id, ticket_number) VALUES (_raffle, _uid, _next);
    _nums := _nums || _next;
  END LOOP;
  UPDATE public.ibc_wallets w SET balance = w.balance - _cost WHERE w.user_id = _uid RETURNING w.balance INTO _bal;
  INSERT INTO public.ibc_transactions(user_id, amount, type, description)
  VALUES (_uid, -_cost, 'spend', left('Boletos sorteo: ' || _r.title, 120));
  RETURN QUERY SELECT _bal, _nums;
END; $$;

CREATE OR REPLACE FUNCTION public.draw_raffle(_raffle uuid)
RETURNS TABLE(winner_user_id uuid, winner_ticket integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _t public.raffle_tickets;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  PERFORM 1 FROM public.raffles WHERE id = _raffle AND status = 'open' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'raffle_closed'; END IF;
  SELECT * INTO _t FROM public.raffle_tickets WHERE raffle_id = _raffle ORDER BY random() LIMIT 1;
  IF _t.id IS NULL THEN RAISE EXCEPTION 'no_tickets'; END IF;
  UPDATE public.raffles SET status = 'drawn', winner_user_id = _t.user_id, winner_ticket = _t.ticket_number, drawn_at = now() WHERE id = _raffle;
  RETURN QUERY SELECT _t.user_id, _t.ticket_number;
END; $$;