import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { loadEditorialChat } from "@/lib/editorial-chat.functions";
import { WritingWorkspace } from "@/components/WritingWorkspace";
import type { EditorialThread } from "@/lib/editorial-chat";
const options = (threadId: string) =>
  queryOptions({
    queryKey: ["editorial-thread", threadId],
    queryFn: () => loadEditorialChat({ data: { threadId } }),
  });
export const Route = createFileRoute("/_authenticated/escritura_/chat/$threadId")({
  head: () => ({
    meta: [
      { title: "Documento y chat | Studio de Escritura Creativa" },
      {
        name: "description",
        content: "Escribe con IsaBot, aplica capítulos a tu documento y descarga tu PDF ilustrado.",
      },
      { property: "og:title", content: "Documento y chat | Studio de Escritura Creativa" },
      {
        property: "og:description",
        content: "Tu obra, tus ilustraciones y el PDF final junto a IsaBot.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(options(params.threadId)),
  component: Page,
});
function Page() {
  const { threadId } = Route.useParams();
  const { data } = useSuspenseQuery(options(threadId));
  return (
    <WritingWorkspace
      key={threadId}
      thread={JSON.parse(data.threadJson) as EditorialThread}
      threads={data.threads}
    />
  );
}
