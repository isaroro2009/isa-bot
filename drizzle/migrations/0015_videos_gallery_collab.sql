ALTER TABLE public.isa_apps ADD COLUMN IF NOT EXISTS remix_of uuid;

CREATE TABLE public.isa_videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  author_name text NOT NULL DEFAULT '',
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  prompt text NOT NULL DEFAULT '',
  storage_path text NOT NULL,
  aspect text NOT NULL DEFAULT '16:9',
  votes integer NOT NULL DEFAULT 0,
  remix_of uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.isa_videos TO anon;
GRANT SELECT, DELETE ON public.isa_videos TO authenticated;
GRANT ALL ON public.isa_videos TO service_role;
ALTER TABLE public.isa_videos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "videos public read" ON public.isa_videos FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "videos owner delete" ON public.isa_videos FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.isa_video_votes (
  video_id uuid NOT NULL REFERENCES public.isa_videos(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (video_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.isa_video_votes TO authenticated;
GRANT ALL ON public.isa_video_votes TO service_role;
ALTER TABLE public.isa_video_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "vv own read" ON public.isa_video_votes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "vv own insert" ON public.isa_video_votes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "vv own delete" ON public.isa_video_votes FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.isa_video_vote_count() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN UPDATE public.isa_videos SET votes = votes + 1 WHERE id = NEW.video_id; RETURN NEW;
  ELSE UPDATE public.isa_videos SET votes = GREATEST(votes - 1, 0) WHERE id = OLD.video_id; RETURN OLD; END IF;
END $$;
CREATE TRIGGER isa_video_votes_count AFTER INSERT OR DELETE ON public.isa_video_votes FOR EACH ROW EXECUTE FUNCTION public.isa_video_vote_count();

CREATE TABLE public.collab_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_type text NOT NULL CHECK (item_type IN ('app','video','notebook')),
  item_id uuid NOT NULL,
  item_title text NOT NULL DEFAULT '',
  owner_id uuid NOT NULL,
  requester_id uuid NOT NULL,
  requester_name text NOT NULL DEFAULT '',
  message text NOT NULL DEFAULT '' CHECK (char_length(message) <= 600),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (item_type, item_id, requester_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.collab_requests TO authenticated;
GRANT ALL ON public.collab_requests TO service_role;
ALTER TABLE public.collab_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "collab read parties" ON public.collab_requests FOR SELECT TO authenticated USING (auth.uid() = requester_id OR auth.uid() = owner_id);
CREATE POLICY "collab insert requester" ON public.collab_requests FOR INSERT TO authenticated WITH CHECK (auth.uid() = requester_id AND owner_id <> requester_id AND status = 'pending');
CREATE POLICY "collab owner answers" ON public.collab_requests FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "collab requester withdraws" ON public.collab_requests FOR DELETE TO authenticated USING (auth.uid() = requester_id);