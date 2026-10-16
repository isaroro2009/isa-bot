CREATE TABLE public.isa_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  emoji text NOT NULL DEFAULT '📁',
  description text NOT NULL DEFAULT '',
  instructions text NOT NULL DEFAULT '',
  knowledge text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.isa_projects TO authenticated;
GRANT ALL ON public.isa_projects TO service_role;
ALTER TABLE public.isa_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own projects" ON public.isa_projects FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.isa_project_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.isa_projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  role text NOT NULL CHECK (role IN ('user','assistant')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.isa_project_messages TO authenticated;
GRANT ALL ON public.isa_project_messages TO service_role;
ALTER TABLE public.isa_project_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own project messages" ON public.isa_project_messages FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.recommended_tools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL,
  category text NOT NULL DEFAULT 'IA',
  url text NOT NULL,
  emoji text NOT NULL DEFAULT '🛠️',
  sponsored boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.recommended_tools TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.recommended_tools TO authenticated;
GRANT ALL ON public.recommended_tools TO service_role;
ALTER TABLE public.recommended_tools ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read active tools" ON public.recommended_tools FOR SELECT TO anon, authenticated USING (active OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins manage tools" ON public.recommended_tools FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.partner_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand text NOT NULL,
  contact_name text NOT NULL,
  email text NOT NULL,
  website text,
  kind text NOT NULL DEFAULT 'listing',
  budget text,
  message text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.partner_applications TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.partner_applications TO authenticated;
GRANT ALL ON public.partner_applications TO service_role;
ALTER TABLE public.partner_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone can apply" ON public.partner_applications FOR INSERT TO anon, authenticated WITH CHECK (status = 'new' AND length(brand) BETWEEN 1 AND 200 AND length(email) BETWEEN 3 AND 254 AND length(message) <= 4000);
CREATE POLICY "admins read applications" ON public.partner_applications FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins update applications" ON public.partner_applications FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins delete applications" ON public.partner_applications FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

INSERT INTO public.recommended_tools (name, description, category, url, emoji, sort_order) VALUES
('Claude', 'Asistente de IA ideal para escribir, analizar documentos largos y programar.', 'IA', 'https://claude.ai', '🧠', 10),
('Canva', 'Diseño gráfico rápido para redes sociales, presentaciones y marca.', 'Diseño', 'https://www.canva.com', '🎨', 20),
('ElevenLabs', 'Voces realistas con IA para tus videos y podcasts.', 'Audio', 'https://elevenlabs.io', '🎙️', 30),
('CapCut', 'Edición de video vertical para TikTok, Reels y Shorts.', 'Video', 'https://www.capcut.com', '🎬', 40),
('Notion', 'Organiza notas, proyectos y tareas en un solo lugar.', 'Productividad', 'https://www.notion.so', '🗂️', 50),
('GitHub', 'Guarda y comparte tu código; colabora con otros desarrolladores.', 'Código', 'https://github.com', '💻', 60);

ALTER TABLE public.library_books
  ADD COLUMN total_pages integer,
  ADD COLUMN current_page integer NOT NULL DEFAULT 0,
  ADD COLUMN target_date date,
  ADD COLUMN reading_streak integer NOT NULL DEFAULT 0,
  ADD COLUMN best_streak integer NOT NULL DEFAULT 0,
  ADD COLUMN last_read_date date,
  ADD COLUMN reminder_enabled boolean NOT NULL DEFAULT true;

CREATE TABLE public.library_book_chat (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.library_books(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  role text NOT NULL CHECK (role IN ('user','assistant')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.library_book_chat TO authenticated;
GRANT ALL ON public.library_book_chat TO service_role;
ALTER TABLE public.library_book_chat ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own book chat" ON public.library_book_chat FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.library_reading_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.library_books(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  read_date date NOT NULL DEFAULT current_date,
  from_page integer NOT NULL DEFAULT 0,
  to_page integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.library_reading_log TO authenticated;
GRANT ALL ON public.library_reading_log TO service_role;
ALTER TABLE public.library_reading_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own reading log" ON public.library_reading_log FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());