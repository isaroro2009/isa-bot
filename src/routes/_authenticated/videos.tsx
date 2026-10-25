import { createFileRoute, Link } from "@tanstack/react-router";
import { IsaVideo } from "@/components/IsaVideo";

export const Route = createFileRoute("/_authenticated/videos")({
  head: () => ({
    meta: [
      { title: "IsaVideo Studio — Videos profesionales con IA | IsaHaven" },
      { name: "description", content: "Convierte tu página web o idea en un video promocional con la dirección creativa de IsaBot." },
      { property: "og:title", content: "IsaVideo Studio — IsaHaven" },
      { property: "og:description", content: "IsaBot convierte tus ideas en videos profesionales con IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: VideoStudio,
});


function VideoStudio() {
  return <main className="mx-auto max-w-3xl px-4 py-8"><Link to="/" className="mb-4 inline-block text-sm underline">← Volver a IsaHaven</Link><IsaVideo /></main>;
}
