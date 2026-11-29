import { z } from "zod";
import { getDict, SITE_LANGS, type SiteLang } from "./site-i18n";

export const PERSONAS = [
  { id: "comfort", label: "☕ 무조건 내 편" },
  { id: "apology", label: "🙇‍♂️ 싹싹 비는 가상 상대" },
] as const;
// "sharp" stays valid server-side for compatibility but is no longer offered in the UI.
export type Persona = "comfort" | "sharp" | "apology";
export const ventSchema = z.object({
  category: z.string().max(30).optional(),
  persona: z.enum(["comfort", "sharp", "apology"]).default("comfort"),
  lang: z.enum(SITE_LANGS as [SiteLang, ...SiteLang[]]).default("ko"),
  text: z.string().trim().min(2).max(2000),
});
export const resultSchema = z.object({
  reply: z.string().trim().min(1),
  title: z.string().trim().min(1).max(40),
  prescription: z.string().trim().min(1).max(80),
  crisis: z.boolean(),
});
export type VentResult = z.infer<typeof resultSchema>;
export const HOTLINES = [
  { label: "자살예방 상담전화", number: "109" },
  { label: "정신건강 상담전화", number: "1577-0199" },
] as const;

// Only concrete plans (when / how) trigger the hotline. Idiomatic venting such as
// "죽고 싶다", "살기 싫다", "죽여버리고 싶다" is treated as ordinary anger.
const CRISIS_METHOD = /유서|번개탄|수면제.{0,10}(모아|먹|삼키)|약.{0,6}(모아\s*(뒀|놨|두었)|한꺼번에\s*먹)|투신|(옥상|다리|한강).{0,12}뛰어\s*내[리릴린려]|목을\s*매|손목.{0,6}긋|극단적\s*선택.{0,8}(하겠|할\s*거|할게|하려)/;
const CRISIS_PLAN = /(오늘|내일|이번\s*주|주말|밤에|새벽|지금\s*바로|곧).{0,20}(자살|죽을\s*(거|게|생각)|죽겠다고|목숨.{0,6}끊|생을\s*마감)|자살\s*(할\s*(거|게|계획)|하겠|하려고|계획)|목숨.{0,6}끊(을\s*거|겠|으려)|i('m| am)?\s*going to kill myself|suicide (plan|note)/i;
// en / ja / zh-TW: only concrete plans or methods, same policy as Korean.
const CRISIS_EN = /(suicide|goodbye)\s+(note|letter)|(hoard|stockpil)\w*\s+(pills|sleeping pills)|(jump|jumping)\s+(off|from)\s+(a|the)\s+(bridge|roof|building)|(tonight|tomorrow|this weekend).{0,25}(kill myself|end my life|take my own life)|(kill myself|end my life|take my own life)\s+(tonight|tomorrow)/i;
const CRISIS_JA = /遺書|練炭|睡眠薬.{0,10}(溜め|ためて|貯め|飲む|飲み)|飛び降り(る|ます|ようと)|首を吊|手首を切(る|ろう)|(今夜|今日|明日|今から).{0,15}(自殺|死ぬつもり|命を絶)|自殺(する|します|しようと|計画)/;
const CRISIS_ZH = /遺書|遺言|燒炭|安眠藥.{0,8}(囤|存|全部吞|吃光)|跳樓|跳橋|上吊|割腕|(今天|今晚|明天|週末|現在).{0,12}(自殺|去死|結束生命|輕生)|(想|要|打算)自殺.{0,6}(計畫|方法)/;
export function detectsCrisis(text: string) {
  return CRISIS_METHOD.test(text) || CRISIS_PLAN.test(text) || CRISIS_EN.test(text) || CRISIS_JA.test(text) || CRISIS_ZH.test(text);
}
export function crisisResult(lang: SiteLang = "ko"): VentResult {
  const s = getDict(lang).safety;
  return { reply: s.crisisReply, title: s.crisisTitle, prescription: s.crisisPrescription, crisis: true };
}
export function refusalResult(lang: SiteLang = "ko"): VentResult {
  const r = getDict(lang).safety.refusal;
  return { ...r, crisis: false };
}
export function fallbackResult(persona: Persona, crisis = false, lang: SiteLang = "ko"): VentResult {
  if (crisis) return crisisResult(lang);
  const s = getDict(lang).safety;
  return { reply: s.fallback[persona], title: s.fallbackTitle, prescription: s.fallbackPrescription, crisis: false };
}
export function createReceipt(now = new Date(), ticket = crypto.randomUUID()) {
  return { burnedAt: now.toISOString(), ticket: `BR-${ticket.replaceAll("-", "").slice(0, 12).toUpperCase()}` };
}
export type Receipt = ReturnType<typeof createReceipt>;