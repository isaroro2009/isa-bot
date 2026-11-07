import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { ArrowLeft, Plus } from "lucide-react";
import { loadEditorialChat, createEditorialChat } from "@/lib/editorial-chat.functions";
import { EditorialChat } from "@/components/EditorialChat";
import { BookArtworkGallery } from "@/components/BookArtworkGallery";
import { KdpPublisher } from "@/components/KdpPublisher";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { EditorialThread } from "@/lib/editorial-chat";

const options = (threadId: string) =>
  queryOptions({
    queryKey: ["editorial-thread", threadId],
    queryFn: () => loadEditorialChat({ data: { threadId } }),
  });
export const Route = createFileRoute("/_authenticated/biblioteca/chat/$threadId")({
  head: () => ({
    meta: [
      { title: "Chat editorial con IsaBot | IsaHaven" },
      {
        name: "description",
        content:
          "Conversa sobre tu manuscrito y crea ilustraciones privadas para maquetar tu libro.",
      },
      { property: "og:title", content: "Chat editorial con IsaBot | IsaHaven" },
      {
        property: "og:description",
        content: "Revisión, conversaciones e imágenes para tu obra en IsaHaven.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(options(params.threadId)),
  component: EditorialPage,
});

function EditorialPage() {
  const { threadId } = Route.useParams();
  const {
    data: { threadJson, threads },
  } = useSuspenseQuery(options(threadId));
  const thread = JSON.parse(threadJson) as EditorialThread;
  const create = useServerFn(createEditorialChat),
    navigate = useNavigate();
  return (
    <main className="editorial-page">
      <header className="editorial-page-head">
        <Button asChild variant="ghost">
          <Link to="/biblioteca">
            <ArrowLeft /> Biblioteca
          </Link>
        </Button>
        <h1>{thread.manuscript_title}</h1>
        <Button
          variant="outline"
          onClick={async () => {
            try {
              const id = await create({
                data: {
                  workId: thread.work_id,
                  title: thread.manuscript_title,
                  genre: thread.genre,
                  text: thread.manuscript,
                  review: thread.review,
                },
              });
              await navigate({ to: "/biblioteca/chat/$threadId", params: { threadId: id } });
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
          <Button key={t.id} asChild variant={t.id === threadId ? "secondary" : "ghost"}>
            <Link to="/biblioteca/chat/$threadId" params={{ threadId: t.id }}>
              {" "}
              {t.title === "Chat editorial" ? `Chat ${i + 1}` : t.title}
            </Link>
          </Button>
        ))}
      </nav>
      <div className="editorial-workspace">
        <section className="editorial-work">
          <h2>Tu escrito</h2>
          <div className="editorial-manuscript">{thread.manuscript}</div>
          <KdpPublisher
            workId={thread.work_id}
            title={thread.manuscript_title}
            genre={thread.genre}
            text={thread.manuscript}
            authorName=""
            initialReview={thread.review}
            hideChatLink
          />
          <BookArtworkGallery workId={thread.work_id} />
        </section>
        <EditorialChat key={thread.id} thread={thread} />
      </div>
    </main>
  );
}
