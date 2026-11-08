import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { loadEditorialChat } from "@/lib/editorial-chat.functions";
import { WritingWorkspace } from "@/components/WritingWorkspace";
import type { EditorialThread } from "@/lib/editorial-chat";

const options = (threadId: string) =>
  queryOptions({
    queryKey: ["editorial-thread", threadId],
    queryFn: () => loadEditorialChat({ data: { threadId } }),
  });
export const Route = createFileRoute("/_authenticated/biblioteca/chat/$threadId")({
  head: () => ({
    meta: [
      { title: "Obra editorial | Studio de Escritura Creativa" },
      {
        name: "description",
        content:
          "Conversa sobre tu manuscrito y crea ilustraciones privadas para maquetar tu libro.",
      },
      { property: "og:title", content: "Obra editorial | Studio de Escritura Creativa" },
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
  return <WritingWorkspace key={thread.id} thread={thread} threads={threads} />;
}
