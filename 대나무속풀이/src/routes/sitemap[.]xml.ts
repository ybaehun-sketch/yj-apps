import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import {
  isSitemapRouteIncluded,
  sitemapPathForLocation,
  sitemapStaticPaths,
  sitemapXML,
  type SitemapEntry,
} from "@/lib/sitemap";

const BASE_URL = "https://bambooforest.app";

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));

        const routeId = "/story/$slug";
        if (isSitemapRouteIncluded(router.routesById[routeId])) {
          const { createClient } = await import("@supabase/supabase-js");
          const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
          const supabase = createClient(process.env["SUPABASE_URL"]!, key, {
            auth: { persistSession: false, autoRefreshToken: false },
            global: {
              fetch: (input, init) => {
                const headers = new Headers(init?.headers);
                if (key.startsWith("sb_") && headers.get("Authorization") === "Bearer " + key) headers.delete("Authorization");
                headers.set("apikey", key);
                return fetch(input, { ...init, headers });
              },
            },
          });
          const pageSize = 1000;
          for (let offset = 0; ; ) {
            const { data, error } = await supabase
              .from("bamboo_stories")
              .select("id, slug, updated_at")
              .eq("published", true)
              .order("id")
              .range(offset, offset + pageSize - 1);
            if (error) throw error;
            if (!data || data.length === 0) break;
            for (const row of data) {
              const lower = row.slug.toLowerCase();
              const isEn = lower.endsWith("--en");
              const isJa = lower.endsWith("--ja");
              const isZhTw = lower.endsWith("--zh-tw");
              const baseSlug = isEn
                ? row.slug.slice(0, -4)
                : isJa
                  ? row.slug.slice(0, -4)
                  : isZhTw
                    ? row.slug.slice(0, -7)
                    : row.slug;
              const targetTo = isEn
                ? "/en/story/$slug"
                : isJa
                  ? "/ja/story/$slug"
                  : isZhTw
                    ? "/zh-tw/story/$slug"
                    : "/story/$slug";
              const location = router.buildLocation({
                to: targetTo,
                params: { slug: baseSlug },
                search: () => ({}),
                hash: "",
              });
              const path = sitemapPathForLocation(router, location, targetTo);
              if (path) entries.push({ path, lastmod: row.updated_at ?? undefined });
            }
            offset += data.length;
          }
        }

        if (entries.length === 0) {
          return new Response("No pages are included in this sitemap.", {
            status: 404,
            headers: { "Cache-Control": "no-store" },
          });
        }
        return new Response(sitemapXML(BASE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
