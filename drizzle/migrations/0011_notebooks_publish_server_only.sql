DROP POLICY "owner manages notebooks" ON public.notebooks;
CREATE POLICY "owner reads notebooks" ON public.notebooks FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "owner creates private notebooks" ON public.notebooks FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND status <> 'public');
CREATE POLICY "owner edits private notebooks" ON public.notebooks FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id AND status <> 'public');
CREATE POLICY "owner deletes notebooks" ON public.notebooks FOR DELETE TO authenticated USING (auth.uid() = user_id);