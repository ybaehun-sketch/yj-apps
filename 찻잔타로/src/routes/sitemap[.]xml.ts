import { createFileRoute } from "@tanstack/react-router";
import { guidePathForLang, parseGuideSlug } from "@/lib/guide-i18n";

const BASE = "https://teacuptarot.com";
const STATIC = ["/", "/about", "/guide", "/en/guide", "/ja/guide", "/zh-tw/guide", "/contact", "/terms", "/privacy"];
const DEFAULT_SUPABASE_URL = "https://zgjpszhkiblaqyrukmey.supabase.co";
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_GR34C0DfqqMh3kZ6Cw1FAA_zG3aclhu";
const LEGACY_LOVABLE_PROJECT_ID = "gdngxtkwkxteiumlvagf";

const esc = (v: string) =>
  v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const { createClient } = await import("@supabase/supabase-js");
        const rawUrl = process.env["SUPABASE_URL"];
        const rawKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
        const useDefault = !rawUrl || !rawKey || rawUrl.includes(LEGACY_LOVABLE_PROJECT_ID);
        const url = useDefault ? DEFAULT_SUPABASE_URL : rawUrl;
        const key = useDefault ? DEFAULT_SUPABASE_PUBLISHABLE_KEY : rawKey;
        const supabase = createClient(url, key, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: {
            fetch: (input, init) => {
              const h = new Headers(init?.headers);
              if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
              h.set("apikey", key);
              return fetch(input, { ...init, headers: h });
            },
          },
        });
        const today = new Date().toISOString().slice(0, 10);
        const urls = STATIC.map((p) => `<url><loc>${BASE}${p}</loc><lastmod>${today}</lastmod></url>`);
        const pageSize = 1000;
        for (let offset = 0; ; ) {
          const { data, error } = await supabase
            .from("guides")
            .select("slug, created_at, updated_at")
            .eq("published", true)
            .order("slug")
            .range(offset, offset + pageSize - 1);
          if (error) break;
          if (!data || data.length === 0) break;
          for (const g of data) {
            const { baseSlug, postLang } = parseGuideSlug(g.slug);
            const rawDate = g.updated_at ?? g.created_at;
            const lastmod = rawDate ? `<lastmod>${rawDate.slice(0, 10)}</lastmod>` : "";
            urls.push(`<url><loc>${BASE}${esc(guidePathForLang(encodeURIComponent(baseSlug), postLang))}</loc>${lastmod}</url>`);
          }
          offset += data.length;
        }
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
        return new Response(xml, { headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" } });
      },
    },
  },
});
