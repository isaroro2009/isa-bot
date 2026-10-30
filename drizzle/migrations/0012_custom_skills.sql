CREATE TABLE public.custom_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  emoji text NOT NULL DEFAULT '⚡',
  description text NOT NULL DEFAULT '',
  instructions text NOT NULL DEFAULT '',
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.custom_skills TO authenticated;
GRANT ALL ON public.custom_skills TO service_role;
ALTER TABLE public.custom_skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner manages skills" ON public.custom_skills FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER custom_skills_updated BEFORE UPDATE ON public.custom_skills FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();