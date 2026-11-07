CREATE TABLE public.notebook_chat_threads (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL DEFAULT auth.uid(),
 work_id uuid NOT NULL REFERENCES public.notebooks(id) ON DELETE CASCADE,
 title text NOT NULL DEFAULT 'Chat editorial',
 manuscript_title text NOT NULL,
 genre text NOT NULL DEFAULT '',
 manuscript text NOT NULL,
 review jsonb,
 messages jsonb NOT NULL DEFAULT '[]'::jsonb,
 busy boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notebook_chat_threads TO authenticated;
GRANT ALL ON public.notebook_chat_threads TO service_role;
ALTER TABLE public.notebook_chat_threads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner editorial chats" ON public.notebook_chat_threads FOR ALL TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.notebooks n WHERE n.id = work_id AND n.user_id = auth.uid())) WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.notebooks n WHERE n.id = work_id AND n.user_id = auth.uid()));
CREATE INDEX notebook_chat_work_idx ON public.notebook_chat_threads(user_id, work_id, created_at);
CREATE TABLE public.notebook_artwork (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL DEFAULT auth.uid(),
 work_id uuid NOT NULL REFERENCES public.notebooks(id) ON DELETE CASCADE,
 thread_id uuid REFERENCES public.notebook_chat_threads(id) ON DELETE SET NULL,
 prompt text NOT NULL,
 storage_path text NOT NULL,
 include_in_pdf boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notebook_artwork TO authenticated;
GRANT ALL ON public.notebook_artwork TO service_role;
ALTER TABLE public.notebook_artwork ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner book artwork" ON public.notebook_artwork FOR ALL TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.notebooks n WHERE n.id = work_id AND n.user_id = auth.uid())) WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.notebooks n WHERE n.id = work_id AND n.user_id = auth.uid()));
CREATE INDEX notebook_artwork_work_idx ON public.notebook_artwork(user_id, work_id, created_at);