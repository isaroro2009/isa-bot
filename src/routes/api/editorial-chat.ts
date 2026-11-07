import { createFileRoute } from "@tanstack/react-router";
import { handleEditorialChat } from "@/lib/editorial-chat.server";

export const Route = createFileRoute("/api/editorial-chat")({
  server: { handlers: { POST: ({ request }) => handleEditorialChat(request) } },
});
