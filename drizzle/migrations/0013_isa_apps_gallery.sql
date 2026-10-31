CREATE TABLE public.isa_apps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  author_name text NOT NULL DEFAULT '',
  title text NOT NULL DEFAULT 'Mi app',
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'Herramientas',
  code text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','public')),
  votes integer NOT NULL DEFAULT 0,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.isa_apps TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.isa_apps TO authenticated;
GRANT ALL ON public.isa_apps TO service_role;
ALTER TABLE public.isa_apps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public apps readable" ON public.isa_apps FOR SELECT USING (status = 'public' OR auth.uid() = user_id);
CREATE POLICY "owner inserts drafts" ON public.isa_apps FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND status = 'draft' AND votes = 0);
CREATE POLICY "owner updates drafts" ON public.isa_apps FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id AND status = 'draft');
CREATE POLICY "owner deletes" ON public.isa_apps FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER isa_apps_updated BEFORE UPDATE ON public.isa_apps FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.isa_app_votes (
  app_id uuid NOT NULL REFERENCES public.isa_apps(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (app_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.isa_app_votes TO authenticated;
GRANT ALL ON public.isa_app_votes TO service_role;
ALTER TABLE public.isa_app_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own votes read" ON public.isa_app_votes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "vote public apps" ON public.isa_app_votes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.isa_apps a WHERE a.id = app_id AND a.status = 'public'));
CREATE POLICY "unvote" ON public.isa_app_votes FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.isa_app_vote_count() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN UPDATE public.isa_apps SET votes = votes + 1 WHERE id = NEW.app_id; RETURN NEW;
  ELSE UPDATE public.isa_apps SET votes = GREATEST(votes - 1, 0) WHERE id = OLD.app_id; RETURN OLD; END IF;
END $$;
CREATE TRIGGER isa_app_votes_count AFTER INSERT OR DELETE ON public.isa_app_votes FOR EACH ROW EXECUTE FUNCTION public.isa_app_vote_count();