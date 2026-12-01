export interface ExpoBuildItem {
  id: string;
  status: string;
  platform: string;
  appVersion: string | null;
  buildProfile: string | null;
  createdAt: string;
}

export interface ExpoAppItem {
  id: string;
  name: string;
  slug: string;
  accountName: string;
  latestBuild: ExpoBuildItem | null;
}

export interface CloudflareSiteTraffic {
  domain: string;
  label: string;
  uniques: number;
  pageViews: number;
  requests: number;
}

export interface SearchConsoleQueryItem {
  query: string;
  clicks: number;
  impressions: number;
}

export interface SearchConsoleSiteSummary {
  siteUrl: string;
  label: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number | null;
  topQueries: SearchConsoleQueryItem[];
}

export interface ExternalIntegrationsSnapshot {
  checkedAt: string;
  expo: {
    connected: boolean;
    username: string | null;
    apps: ExpoAppItem[];
    errorMessage: string | null;
  };
  cloudflare: {
    connected: boolean;
    needsAnalyticsPermission: boolean;
    sites: CloudflareSiteTraffic[];
    errorMessage: string | null;
  };
  searchConsole: {
    connected: boolean;
    serviceAccountEmail: string | null;
    periodDays: number;
    sites: SearchConsoleSiteSummary[];
    errorMessage: string | null;
  };
}

const STUDIO_CF_ZONES = [
  { id: "ac9e1bcf75a4e7169c496ecc082b0494", domain: "teacuptarot.com", label: "찻잔타로" },
  { id: "a2ea1511bc3966f1eea6eff2917a8d5d", domain: "dreamsoban.app", label: "꿈소반" },
  { id: "82391a9f4586fb70509c8916f8c5f5de", domain: "bambooforest.app", label: "대나무속풀이" },
  { id: "a3c9548b4e25f0101c8a07e9978a9156", domain: "wooldongne.com", label: "우리동네 웹" },
  { id: "ac8a4e839aefd7822865e5a59cb68b46", domain: "yjstudio.app", label: "회사홈페이지" },
] as const;

async function resolveExpoToken(): Promise<string | null> {
  const envToken = process.env["EXPO_TOKEN"]?.trim();
  if (envToken) return envToken;

  try {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const candidates = [
      path.resolve(process.cwd(), "..", "..", "비밀키", "울동네", "expo_token.txt"),
      "D:\\projects\\비밀키\\울동네\\expo_token.txt",
      "C:\\dev\\yj-apps\\비밀키\\울동네\\expo_token.txt",
    ];
    for (const localPath of candidates) {
      if (fs.existsSync(localPath)) {
        const token = fs.readFileSync(localPath, "utf8").trim();
        if (token) return token;
      }
    }
  } catch {
    // ignore in serverless environments
  }
  return null;
}

async function resolveCloudflareToken(): Promise<string | null> {
  const envToken = process.env["CLOUDFLARE_API_TOKEN"]?.trim();
  if (envToken) return envToken;

  try {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const candidates = [
      path.resolve(process.cwd(), ".env.local"),
      path.resolve(process.cwd(), "..", "..", "비밀키", "찻잔타로", ".env.local"),
      path.resolve(process.cwd(), "..", "찻잔타로", ".env.local"),
      "D:\\projects\\비밀키\\찻잔타로\\.env.local",
      "C:\\dev\\yj-apps\\비밀키\\찻잔타로\\.env.local",
    ];
    for (const envFile of candidates) {
      if (fs.existsSync(envFile)) {
        const content = fs.readFileSync(envFile, "utf8");
        for (const line of content.split(/\r?\n/)) {
          if (line.startsWith("CLOUDFLARE_API_TOKEN=")) {
            const val = line.slice("CLOUDFLARE_API_TOKEN=".length).trim().replace(/^['"]|['"]$/g, "");
            if (val) return val;
          }
        }
      }
    }
  } catch {
    // ignore in serverless environments
  }
  return null;
}

async function fetchExpoStatus(): Promise<ExternalIntegrationsSnapshot["expo"]> {
  const token = await resolveExpoToken();
  if (!token) {
    return {
      connected: false,
      username: null,
      apps: [],
      errorMessage: "Expo 연결 열쇠가 아직 등록되지 않았습니다.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const query = `{
      me {
        username
        accounts {
          name
          apps(limit: 10, offset: 0) {
            id
            name
            slug
            builds(limit: 1, offset: 0) {
              id
              status
              platform
              appVersion
              buildProfile
              createdAt
            }
          }
        }
      }
    }`;
    const res = await fetch("https://api.expo.dev/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query }),
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        connected: false,
        username: null,
        apps: [],
        errorMessage: `Expo 서버 응답 오류 (${res.status})`,
      };
    }
    const json = (await res.json()) as {
      data?: {
        me?: {
          username?: string;
          accounts?: Array<{
            name: string;
            apps?: Array<{
              id: string;
              name: string;
              slug: string;
              builds?: ExpoBuildItem[];
            }>;
          }>;
        };
      };
    };

    const me = json.data?.me;
    const apps: ExpoAppItem[] = [];
    for (const acc of me?.accounts ?? []) {
      for (const app of acc.apps ?? []) {
        if (!app.builds?.length && app.name === acc.name) continue;
        apps.push({
          id: app.id,
          name: app.name,
          slug: app.slug,
          accountName: acc.name,
          latestBuild: app.builds?.[0] ?? null,
        });
      }
    }

    return {
      connected: true,
      username: me?.username ?? null,
      apps,
      errorMessage: null,
    };
  } catch {
    return {
      connected: false,
      username: null,
      apps: [],
      errorMessage: "Expo 서버와 연결 시간이 초과되었습니다.",
    };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchCloudflareTraffic(): Promise<ExternalIntegrationsSnapshot["cloudflare"]> {
  const token = await resolveCloudflareToken();
  if (!token) {
    return {
      connected: false,
      needsAnalyticsPermission: false,
      sites: [],
      errorMessage: "클라우드플레어 연결 열쇠가 아직 등록되지 않았습니다.",
    };
  }

  const kstToday = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const since = `${kstToday.slice(0, 8)}01`;
  const until = kstToday;
  const zoneIds = STUDIO_CF_ZONES.map((z) => `"${z.id}"`).join(", ");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const query = `{
      viewer {
        zones(filter: {zoneTag_in: [${zoneIds}]}) {
          zoneTag
          httpRequests1dGroups(limit: 31, filter: {date_geq: "${since}", date_leq: "${until}"}) {
            sum { requests pageViews }
            uniq { uniques }
          }
        }
      }
    }`;

    const res = await fetch("https://api.cloudflare.com/client/v4/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return {
        connected: false,
        needsAnalyticsPermission: false,
        sites: [],
        errorMessage: `클라우드플레어 응답 오류 (${res.status})`,
      };
    }

    const json = (await res.json()) as {
      data?: {
        viewer?: {
          zones?: Array<{
            zoneTag: string;
            httpRequests1dGroups?: Array<{
              sum?: { requests?: number; pageViews?: number };
              uniq?: { uniques?: number };
            }>;
          }>;
        };
      };
      errors?: Array<{ message?: string; extensions?: { code?: string } }>;
    };

    if (json.errors?.length) {
      const isAuthz = json.errors.some(
        (e) => e.extensions?.code === "authz" || (e.message ?? "").includes("analytics.read"),
      );
      return {
        connected: false,
        needsAnalyticsPermission: isAuthz,
        sites: [],
        errorMessage: isAuthz
          ? "클라우드플레어 열쇠에 '방문자 통계 읽기(Zone Analytics Read)' 권한이 아직 없습니다."
          : "클라우드플레어 통계를 불러오지 못했습니다.",
      };
    }

    const zoneMap = new Map(
      (json.data?.viewer?.zones ?? []).map((z) => [z.zoneTag, z.httpRequests1dGroups ?? []]),
    );

    const sites: CloudflareSiteTraffic[] = STUDIO_CF_ZONES.map((cfg) => {
      const rows = zoneMap.get(cfg.id) ?? [];
      const uniques = rows.reduce((acc, r) => acc + (r.uniq?.uniques ?? 0), 0);
      const pageViews = rows.reduce((acc, r) => acc + (r.sum?.pageViews ?? 0), 0);
      const requests = rows.reduce((acc, r) => acc + (r.sum?.requests ?? 0), 0);
      return {
        domain: cfg.domain,
        label: cfg.label,
        uniques,
        pageViews,
        requests,
      };
    });

    return {
      connected: true,
      needsAnalyticsPermission: false,
      sites,
      errorMessage: null,
    };
  } catch {
    return {
      connected: false,
      needsAnalyticsPermission: false,
      sites: [],
      errorMessage: "클라우드플레어 연결 시간이 초과되었습니다.",
    };
  } finally {
    clearTimeout(timer);
  }
}

const SITE_LABEL_MAP: Array<{ match: string; label: string }> = [
  { match: "teacuptarot.com", label: "찻잔타로" },
  { match: "dreamsoban.app", label: "꿈소반" },
  { match: "bambooforest.app", label: "대나무속풀이" },
  { match: "wooldongne.com", label: "우리동네 웹" },
  { match: "yjstudio.app", label: "회사홈페이지" },
];

function resolveSiteLabel(siteUrl: string): string {
  const lower = siteUrl.toLowerCase();
  const found = SITE_LABEL_MAP.find((item) => lower.includes(item.match));
  if (found) return found.label;
  return siteUrl.replace(/^sc-domain:/, "").replace(/^https?:\/\//, "").replace(/\/$/, "");
}

async function fetchSearchConsoleMetrics(): Promise<ExternalIntegrationsSnapshot["searchConsole"]> {
  const { resolveServiceAccount, fetchGoogleAccessToken } = await import("./google-play-sync.server");
  const sa = await resolveServiceAccount();
  if (!sa) {
    return {
      connected: false,
      serviceAccountEmail: null,
      periodDays: 7,
      sites: [],
      errorMessage: "구글 공용 열쇠(google-play-reader.json)가 아직 등록되지 않았습니다.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const token = await fetchGoogleAccessToken(
      sa,
      "https://www.googleapis.com/auth/webmasters.readonly",
    );

    const sitesRes = await fetch("https://www.googleapis.com/webmasters/v3/sites", {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    });

    if (!sitesRes.ok) {
      return {
        connected: false,
        serviceAccountEmail: sa.client_email,
        periodDays: 7,
        sites: [],
        errorMessage:
          sitesRes.status === 403
            ? "구글 클라우드에서 서치콘솔 조회 스위치가 아직 켜지지 않았습니다."
            : `서치콘솔 연결 오류 (${sitesRes.status})`,
      };
    }

    const sitesJson = (await sitesRes.json()) as {
      siteEntry?: Array<{ siteUrl?: string; permissionLevel?: string }>;
    };

    const authorizedSites = (sitesJson.siteEntry ?? [])
      .map((s) => s.siteUrl)
      .filter((u): u is string => Boolean(u));

    if (authorizedSites.length === 0) {
      return {
        connected: false,
        serviceAccountEmail: sa.client_email,
        periodDays: 7,
        sites: [],
        errorMessage: "서치콘솔에 초대된 사이트가 아직 없습니다. 설정에서 아래 주소를 추가해 주세요.",
      };
    }

    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startStr = startDate.toISOString().slice(0, 10);
    const endStr = endDate.toISOString().slice(0, 10);

    const siteResults = await Promise.all(
      authorizedSites.map(async (siteUrl): Promise<SearchConsoleSiteSummary> => {
        const encoded = encodeURIComponent(siteUrl);
        const queryUrl = `https://www.googleapis.com/webmasters/v3/sites/${encoded}/searchAnalytics/query`;

        const [summaryRes, queriesRes] = await Promise.all([
          fetch(queryUrl, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ startDate: startStr, endDate: endStr }),
            signal: controller.signal,
          }),
          fetch(queryUrl, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              startDate: startStr,
              endDate: endStr,
              dimensions: ["query"],
              rowLimit: 3,
            }),
            signal: controller.signal,
          }),
        ]);

        const summaryJson = summaryRes.ok
          ? ((await summaryRes.json()) as {
              rows?: Array<{ clicks?: number; impressions?: number; ctr?: number; position?: number }>;
            })
          : { rows: [] };

        const queriesJson = queriesRes.ok
          ? ((await queriesRes.json()) as {
              rows?: Array<{ keys?: string[]; clicks?: number; impressions?: number }>;
            })
          : { rows: [] };

        const agg = summaryJson.rows?.[0];
        const topQueries: SearchConsoleQueryItem[] = (queriesJson.rows ?? []).map((r) => ({
          query: r.keys?.[0] ?? "",
          clicks: Math.round(r.clicks ?? 0),
          impressions: Math.round(r.impressions ?? 0),
        }));

        return {
          siteUrl,
          label: resolveSiteLabel(siteUrl),
          clicks: Math.round(agg?.clicks ?? 0),
          impressions: Math.round(agg?.impressions ?? 0),
          ctr: Number(((agg?.ctr ?? 0) * 100).toFixed(1)),
          position: agg?.position ? Number(agg.position.toFixed(1)) : null,
          topQueries,
        };
      }),
    );

    return {
      connected: true,
      serviceAccountEmail: sa.client_email,
      periodDays: 7,
      sites: siteResults,
      errorMessage: null,
    };
  } catch {
    return {
      connected: false,
      serviceAccountEmail: sa.client_email,
      periodDays: 7,
      sites: [],
      errorMessage: "구글 서치콘솔 연결 시간이 초과되었거나 오류가 발생했습니다.",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function getExternalIntegrationsStatus(): Promise<ExternalIntegrationsSnapshot> {
  const [cloudflare, searchConsole] = await Promise.all([
    fetchCloudflareTraffic(),
    fetchSearchConsoleMetrics(),
  ]);
  return {
    checkedAt: new Date().toISOString(),
    expo: {
      connected: false,
      username: null,
      apps: [],
      errorMessage: null,
    },
    cloudflare,
    searchConsole,
  };
}
