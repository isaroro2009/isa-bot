import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ArrowLeft, Plus, BookOpen } from "lucide-react";
import { toast } from "sonner";
import {
  listWritingWorks,
  createWritingWork,
  listEditorialChats,
  createEditorialChat,
} from "@/lib/editorial-chat.functions";
import { Button } from "@/components/ui/button";
import art from "@/assets/tools/notes.jpg";
const options = queryOptions({ queryKey: ["writing-works"], queryFn: () => listWritingWorks() });
export const Route = createFileRoute("/_authenticated/escritura")({
  head: () => ({
    meta: [
      { title: "Studio de Escritura Creativa | IsaHaven" },
      {
        name: "description",
        content:
          "Tus historias y novelas en un espacio de escritura con IsaBot, ilustraciones y PDF final.",
      },
      { property: "og:title", content: "Studio de Escritura Creativa | IsaHaven" },
      {
        property: "og:description",
        content: "Historias, manuscritos e ilustraciones junto a IsaBot.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(options),
  component: Page,
});
function Page() {
  const { data: works } = useSuspenseQuery(options);
  const create = useServerFn(createWritingWork),
    chats = useServerFn(listEditorialChats),
    chat = useServerFn(createEditorialChat),
    navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  async function open(work: { id: string; title: string; genre: string; content: string }) {
    const threads = await chats({ data: { workId: work.id } });
    const id =
      threads[0]?.id ??
      (await chat({
        data: {
          workId: work.id,
          title: work.title,
          genre: work.genre,
          text: work.content,
          review: null,
        },
      }));
    await navigate({ to: "/escritura/chat/$threadId", params: { threadId: id } });
  }
  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo abrir la obra.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="editorial-page writing-home">
      <header className="editorial-page-head">
        <Button asChild variant="ghost">
          <Link to="/">
            <ArrowLeft /> IsaHaven
          </Link>
        </Button>
        <h1>Studio de Escritura Creativa</h1>
        <Button
          disabled={busy}
          onClick={() =>
            void run(async () => {
              const id = await create();
              await open({ id, title: "Mi nueva obra", genre: "historia", content: "" });
            })
          }
        >
          <Plus /> Nueva obra
        </Button>
      </header>
      <section className="writing-works">
        <h2>Mis obras</h2>
        {!works.length && (
          <img className="writing-empty-art" src={art} alt="Cuaderno de escritura creativa" />
        )}
        <div className="writing-works-grid">
          {works.map((w) => (
            <Button
              key={w.id}
              variant="outline"
              disabled={busy}
              className="writing-work-item"
              onClick={() => void run(() => open(w))}
            >
              <BookOpen />
              <strong>{w.title}</strong>
              <span>
                {w.genre} · {w.content.split(/\s+/).filter(Boolean).length} palabras
              </span>
            </Button>
          ))}
        </div>
      </section>
    </main>
  );
}
