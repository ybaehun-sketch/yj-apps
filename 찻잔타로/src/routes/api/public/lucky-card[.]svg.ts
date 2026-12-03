import { createFileRoute } from "@tanstack/react-router";
import { decodeLuckyCardToken } from "@/lib/tarot";

function escXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapAction(text: string, maxChars = 16): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if ((cur + " " + w).length <= maxChars) {
      cur += " " + w;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

export const Route = createFileRoute("/api/public/lucky-card.svg")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const data = decodeLuckyCardToken(url.searchParams.get("d"));
        if (!data) {
          return new Response("Invalid card", { status: 400 });
        }

        const isEn = data.lang === "en";
        const isJa = data.lang === "ja";
        const isZh = data.lang === "zh-TW";
        const title = isEn ? "Today's Lucky Card" : isJa ? "今日のラッキーカード" : isZh ? "今日幸運卡" : "오늘의 행운 카드";
        const colorLabel = isEn ? "COLOR" : isJa ? "色" : isZh ? "顏色" : "색";
        const numLabel = isEn ? "NUMBER" : isJa ? "数字" : isZh ? "數字" : "숫자";
        const actionLabel = isEn ? "TODAY'S LUCKY ACTION" : isJa ? "今日のラッキー行動" : isZh ? "今日幸運行動" : "오늘의 행운 행동";
        const footerText = isEn ? "Teacup Tarot · teacuptarot.com" : isJa ? "茶盞タロット · teacuptarot.com" : isZh ? "茶盞塔羅 · teacuptarot.com" : "찻잔타로 · teacuptarot.com";

        const actionLines = wrapAction(`“${data.action}”`, isEn ? 24 : 15);
        const actionSvg = actionLines
          .map(
            (line, i) =>
              `<text x="270" y="${540 + i * 38}" text-anchor="middle" font-family="serif" font-size="26" font-weight="700" fill="#3D2B1D">${escXml(line)}</text>`,
          )
          .join("");

        const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="540" height="960" viewBox="0 0 540 960">
  <defs>
    <radialGradient id="bgTop" cx="50%" cy="0%" r="60%">
      <stop offset="0%" stop-color="#C49A52" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#FDFAF4" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="bgBot" cx="50%" cy="110%" r="55%">
      <stop offset="0%" stop-color="#E0BC8C" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#FDFAF4" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="540" height="960" rx="32" fill="#FDFAF4"/>
  <rect width="540" height="960" rx="32" fill="url(#bgTop)"/>
  <rect width="540" height="960" rx="32" fill="url(#bgBot)"/>
  <rect x="20" y="20" width="500" height="920" rx="22" fill="none" stroke="#C49A52" stroke-opacity="0.7" stroke-width="2"/>
  <rect x="30" y="30" width="480" height="900" rx="16" fill="none" stroke="#C49A52" stroke-opacity="0.3" stroke-width="1.5"/>

  <text x="270" y="108" text-anchor="middle" font-family="sans-serif" font-size="14" letter-spacing="6" font-weight="600" fill="#A85A32">TEACUP TAROT</text>
  <text x="270" y="154" text-anchor="middle" font-family="serif" font-size="36" font-weight="700" fill="#3D2B1D">${escXml(title)}</text>
  <text x="270" y="188" text-anchor="middle" font-family="sans-serif" font-size="16" letter-spacing="2" fill="#4A3525" fill-opacity="0.65">${escXml(data.date)}</text>

  <text x="165" y="325" text-anchor="middle" font-family="sans-serif" font-size="15" letter-spacing="2" fill="#A85A32">${escXml(colorLabel)}</text>
  <circle cx="118" cy="364" r="11" fill="${escXml(data.colorHex)}" stroke="#4A3525" stroke-opacity="0.2" stroke-width="1.5"/>
  <text x="176" y="372" text-anchor="middle" font-family="serif" font-size="25" font-weight="700" fill="#3D2B1D">${escXml(data.color)}</text>

  <line x1="270" y1="312" x2="270" y2="384" stroke="#C49A52" stroke-opacity="0.45" stroke-width="2"/>

  <text x="375" y="325" text-anchor="middle" font-family="sans-serif" font-size="15" letter-spacing="2" fill="#A85A32">${escXml(numLabel)}</text>
  <text x="375" y="376" text-anchor="middle" font-family="serif" font-size="34" font-weight="700" fill="#3D2B1D">${escXml(data.number)}</text>

  <line x1="215" y1="450" x2="325" y2="450" stroke="#C49A52" stroke-opacity="0.6" stroke-width="2"/>
  <text x="270" y="492" text-anchor="middle" font-family="sans-serif" font-size="14" letter-spacing="4" fill="#A85A32">${escXml(actionLabel)}</text>
  ${actionSvg}
  <line x1="215" y1="675" x2="325" y2="675" stroke="#C49A52" stroke-opacity="0.6" stroke-width="2"/>

  <text x="270" y="875" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="600" fill="#A85A32">${escXml(footerText)}</text>
</svg>`;

        return new Response(svg, {
          headers: {
            "Content-Type": "image/svg+xml; charset=utf-8",
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        });
      },
    },
  },
});
