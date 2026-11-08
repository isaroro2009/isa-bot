import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, Save } from "lucide-react";
import { toast } from "sonner";
import { createEditorialChat, saveWritingDocument } from "@/lib/editorial-chat.functions";
import { EditorialChat } from "./EditorialChat";
import { BookArtworkGallery } from "./BookArtworkGallery";
import { KdpPublisher } from "./KdpPublisher";
import { Button } from "./ui/button";
import type { EditorialThread } from "@/lib/editorial-chat";

export function WritingWorkspace({
  thread,
  threads,
}: {
  thread: EditorialThread;
  threads: { id: string; title: string }[];
}) {
  const [text, setText] = useState(thread.manuscript);
  const [title, setTitle] = useState(thread.manuscript_title);
  const [saving, setSaving] = useState(false);
  const base = useRef(thread.manuscript);
  const titleBase = useRef(thread.manuscript_title);
  const dirty = text !== base.current || title !== titleBase.current;
  const save = useServerFn(saveWritingDocument),
    create = useServerFn(createEditorialChat);
  const client = useQueryClient(),
    navigate = useNavigate();
  useEffect(() => {
    if (text === base.current && title === titleBase.current) {
      setText(thread.manuscript);
      setTitle(thread.manuscript_title);
      base.current = thread.manuscript;
      titleBase.current = thread.manuscript_title;
    }
    // Preserve local unsaved edits while another chat refreshes the canonical text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thread.manuscript, thread.manuscript_title]);
  async function persist() {
    if (!dirty) return;
    setSaving(true);
    try {
      await save({ data: { workId: thread.work_id, text, title, previous: base.current } });
      base.current = text;
      titleBase.current = title;
      await client.invalidateQueries({ queryKey: ["editorial-thread", thread.id] });
      void client.invalidateQueries({ queryKey: ["writing-works"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo guardar.");
      throw e;
    } finally {
      setSaving(false);
    }
  }
  return (
    <main className="editorial-page">
      <header className="editorial-page-head">
        <Button asChild variant="ghost">
          <Link to="/escritura">
            <ArrowLeft /> Mis obras
          </Link>
        </Button>
        <h1>Studio de Escritura Creativa</h1>
        <Button
          variant="outline"
          disabled={saving}
          onClick={async () => {
            try {
              await persist();
              const id = await create({
                data: {
                  workId: thread.work_id,
                  title,
                  genre: thread.genre,
                  text,
                  review: thread.review,
                },
              });
              await navigate({ to: "/escritura/chat/$threadId", params: { threadId: id } });
            } catch (e) {
              toast.error(e instanceof Error ? e.message : "No se pudo crear el chat.");
            }
          }}
        >
          <Plus /> Nuevo chat
        </Button>
      </header>
      <nav className="editorial-threads" aria-label="Conversaciones de esta obra">
        {threads.map((t, i) => (
          <Button
            key={t.id}
            variant={t.id === thread.id ? "secondary" : "ghost"}
            disabled={saving}
            onClick={async () => {
              try {
                await persist();
                await navigate({ to: "/escritura/chat/$threadId", params: { threadId: t.id } });
              } catch {
                return;
              }
            }}
          >
            {t.title === "Chat editorial" ? `Chat ${i + 1}` : t.title}
          </Button>
        ))}
      </nav>
      <div className="editorial-workspace">
        <section className="editorial-work">
          <div className="writing-document-head">
            <h2>Tu documento</h2>
            <Button
              variant="outline"
              size="sm"
              disabled={!dirty || saving}
              onClick={() => void persist().catch(() => undefined)}
            >
              <Save /> {saving ? "Guardando…" : dirty ? "Guardar cambios" : "Guardado"}
            </Button>
          </div>
          <input
            className="writing-title"
            aria-label="Título de la obra"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            className="editorial-manuscript writing-document"
            aria-label="Texto de la obra"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={200000}
            placeholder="Había una vez…"
          />
          <KdpPublisher
            workId={thread.work_id}
            title={title}
            genre={thread.genre}
            text={text}
            authorName=""
            initialReview={thread.review}
            hideChatLink
          />
          <BookArtworkGallery workId={thread.work_id} />
        </section>
        <EditorialChat key={thread.id} thread={thread} beforeSend={persist} />
      </div>
    </main>
  );
}
