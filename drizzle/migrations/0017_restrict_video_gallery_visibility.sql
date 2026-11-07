ALTER TABLE public.isa_videos ADD COLUMN is_published boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.isa_videos.is_published IS 'Public gallery visibility; enabled only by the authenticated publish action. Existing rows were already explicitly published.';
UPDATE public.isa_videos SET is_published = true;
ALTER POLICY "videos public read" ON public.isa_videos USING (is_published = true);
CREATE POLICY "videos owner read" ON public.isa_videos FOR SELECT TO authenticated USING (auth.uid() = user_id);
