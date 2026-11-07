import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync(new URL("./video-gallery.functions.ts", import.meta.url), "utf8");
const migration = readFileSync(new URL("../../drizzle/migrations/0017_restrict_video_gallery_visibility.sql", import.meta.url), "utf8");

describe("video gallery visibility security invariants", () => {
  it("defaults new records to private and limits public reads to published videos", () => {
    expect(migration).toContain("is_published boolean NOT NULL DEFAULT false");
    expect(migration).toContain('ALTER POLICY "videos public read" ON public.isa_videos USING (is_published = true)');
    expect(migration).toContain('FOR SELECT TO authenticated USING (auth.uid() = user_id)');
  });

  it("keeps existing explicitly published gallery entries visible", () => {
    expect(migration).toContain("UPDATE public.isa_videos SET is_published = true");
  });

  it("sets publication only in the authenticated publishing handler", () => {
    const publishing = source.split("export const listPublicVideos")[0];
    expect(publishing).toContain(".middleware([requireSupabaseAuth])");
    expect(publishing).toContain("is_published: true");
    expect(publishing).toContain("user_id: context.userId");
  });

  it("uses public RLS and filters visibility before signing playback links", () => {
    const listing = source.split("export const listPublicVideos")[1];
    expect(listing).toContain('publicClient.from("isa_videos")');
    expect(listing).toContain('.eq("is_published", true)');
    expect(listing).not.toContain('supabaseAdmin.from("isa_videos")');
    expect(listing.indexOf('.eq("is_published", true)')).toBeLessThan(listing.indexOf("createSignedUrls"));
  });
});