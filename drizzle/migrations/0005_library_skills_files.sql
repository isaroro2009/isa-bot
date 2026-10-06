ALTER TABLE public.museum_certificates ADD COLUMN IF NOT EXISTS file_path text, ADD COLUMN IF NOT EXISTS file_name text, ADD COLUMN IF NOT EXISTS file_mime text, ADD COLUMN IF NOT EXISTS file_size bigint;

CREATE TABLE public.library_books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  author text NOT NULL DEFAULT '',
  cover_path text,
  file_path text,
  file_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.library_books TO authenticated;
GRANT ALL ON public.library_books TO service_role;
ALTER TABLE public.library_books ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own books" ON public.library_books FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE TRIGGER library_books_updated_at BEFORE UPDATE ON public.library_books FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.library_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.library_books(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  chapter text NOT NULL DEFAULT '' CHECK (char_length(chapter) <= 200),
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 8000),
  feedback text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.library_notes TO authenticated;
GRANT ALL ON public.library_notes TO service_role;
ALTER TABLE public.library_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own notes" ON public.library_notes FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.library_books b WHERE b.id = book_id AND b.user_id = auth.uid()));
CREATE INDEX library_notes_book_idx ON public.library_notes(book_id, created_at);

CREATE TABLE public.user_skills (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  skill_id text NOT NULL CHECK (char_length(skill_id) <= 40),
  enabled boolean NOT NULL DEFAULT true,
  installed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, skill_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_skills TO authenticated;
GRANT ALL ON public.user_skills TO service_role;
ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own skills" ON public.user_skills FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "isahaven files read own" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'isahaven-files' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "isahaven files insert own" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'isahaven-files' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "isahaven files update own" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'isahaven-files' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "isahaven files delete own" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'isahaven-files' AND (storage.foldername(name))[1] = auth.uid()::text);