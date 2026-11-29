import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { askOpenAIJson, OpenAIError } from "./openai-direct";
import { SERVER_ERRORS, type SiteLang } from "./site-i18n";

const LangSchema = z.enum(["ko", "en", "ja", "zh-TW"]).default("ko");

const LANG_RULES: Record<Exclude<SiteLang, "ko">, string> = {
  en: `You are a warm, slightly mystical dream interpreter, well versed in traditional Eastern dream lore and modern Jungian/Freudian psychology.
Write EVERY text value of the JSON in natural, friendly American English, the way a thoughtful blogger would talk to a reader: gentle, empathetic, conversational, no stiff translated phrasing and no cliches like "delve" or "tapestry". Do not use Korean.
Output only the requested JSON object.
"energy" is the dream energy gauge (an integer 0-100). Use 5-40 for meaningless, everyday-residue dreams and 70-100 for intensely auspicious dreams (pigs, dragons, fire, ancestors, feces, clear water, big animals, etc.). Never use 41-69.`,
  ja: `あなたは、東洋の伝統的な夢判断とユング／フロイトの現代心理学に通じた、あたたかく少し神秘的な夢の読み解き手です。
JSONのすべての文章は、自然な日本語で、親しみやすい丁寧語（です・ます調）で書いてください。ブログ記事のように読者に語りかける口調で、翻訳調や硬い言い回しは避けてください。韓国語は使わないでください。
必ず指定されたJSONオブジェクトだけを出力してください。
"energy"は夢のエネルギーゲージ（0〜100の整数）です。意味のない日常の名残のような夢なら5〜40、強烈な吉夢（豚、龍、火、ご先祖、排泄物、澄んだ水、大きな動物など）なら70〜100にしてください。41〜69は使わないでください。`,
  "zh-TW": `你是一位溫暖又帶點神秘感的解夢師，精通東方傳統解夢，也熟悉榮格與佛洛伊德的現代心理學。
JSON 中所有文字內容，請一律使用自然的台灣繁體中文，語氣像用心的部落客在和讀者聊天：親切、有同理心、口語自然，不要有翻譯腔，用詞要符合台灣習慣（例如「影片」「資訊」「網路」「超」「蠻」），不要出現韓文。
只輸出要求的 JSON 物件。
"energy" 是夢境能量值（0～100 的整數）。沒什麼意義、只是日常殘影的雜夢給 5～40，強烈的吉夢（豬、龍、火、祖先、糞便、清澈的水、大型動物等）給 70～100，請不要使用 41～69。`,
};

const JSON_HINT: Record<SiteLang, string> = {
  ko: "(JSON으로 답해 주세요.)",
  en: "(Respond in JSON only.)",
  ja: "（JSONのみで答えてください。）",
  "zh-TW": "（請只用 JSON 回答。）",
};

export type FirstReading = {
  keywords: string[];
  summary: string;
  traditional: string;
  psychological: string;
  hookQuestion: string;
  energy: number;
  talisman?: { head: string; body: string } | null;
};

export type DeepReading = {
  title: string;
  connection: string;
  prescription: string;
  advice: string[];
  energy: number;
};

const SYSTEM = `당신은 동양 전통 해몽과 융/프로이트 현대 심리학에 정통한 따뜻하고 신비로운 꿈 해석가입니다.
항상 한국어로, 부드럽고 공감하는 존댓말로 답하세요. 반드시 요청된 JSON 형식만 출력하세요.
"energy"는 꿈 에너지 게이지(0~100 정수)입니다. 의미없고 일상 잔상 같은 개꿈이면 5~40, 강렬한 길몽(돼지, 용, 불, 조상, 똥, 맑은 물, 큰 동물 등)이면 70~100으로 판정하세요. 41~69는 사용하지 마세요.`;

async function askJson<T>(user: string, lang: SiteLang = "ko"): Promise<T> {
  try {
    const system = lang === "ko" ? SYSTEM + "\n반드시 JSON 객체로만 답하세요." : LANG_RULES[lang] + "\nOutput a single JSON object only.";
    const text = await askOpenAIJson(system, user, 4000, JSON_HINT[lang]);
    if (!text) throw new Error("empty");
    return JSON.parse(text) as T;
  } catch (e) {
    console.error("dream ai error", e instanceof OpenAIError ? e.status : e);
    if (e instanceof OpenAIError && e.status === 429)
      throw new Error(SERVER_ERRORS[lang].busy);
    if (e instanceof OpenAIError && (e.status === 402 || e.status === 403))
      throw new Error(SERVER_ERRORS[lang].quota);
    throw new Error(SERVER_ERRORS[lang].fog);
  }
}

function clampEnergy(n: unknown) {
  let v = Math.round(Number(n));
  if (!Number.isFinite(v)) v = 30;
  v = Math.max(0, Math.min(100, v));
  if (v > 40 && v < 70) v = v < 55 ? 38 : 72;
  return v;
}

function firstPrompt(lang: SiteLang, dream: string): string {
  if (lang === "en")
    return `Please interpret the following dream.\nDream: """${dream}"""\n\nJSON keys: keywords (an array of exactly 3 key symbol keywords, each 1-3 words), summary (1-2 sentences summarizing the symbols), traditional (3-4 sentences from the traditional Eastern dream-lore point of view), psychological (3-4 sentences from the modern psychology point of view), hookQuestion (a gentle question like "Dreams like this often show up when... Has something been weighing on you lately?", tailored to the dream), energy (integer), talisman (an object for a good-luck charm: "head" is one witty, casual line under 70 characters that plays off the concrete scene of this dream, in the spirit of "Not every ___ dream is just a ___ dream~"; "body" is one cute, playful good-luck prescription the reader can do today, casual tone, under 80 characters, e.g. "Drink a glass of warm water and the jitters are gone!").`;
  if (lang === "ja")
    return `次の夢を読み解いてください。\n夢："""${dream}"""\n\nJSONのキー：keywords（夢のキーワードをちょうど3個の配列、各2〜8文字）, summary（シンボルの要約を1〜2文）, traditional（伝統的な夢判断の視点で3〜4文）, psychological（現代心理学の視点で3〜4文）, hookQuestion（「こうした夢は〜のときによく見ます。最近、気になることや悩みごとはありませんでしたか？」という形で、夢に合わせて前半を調整）, energy（整数）, talisman（厄除けお守りの文言オブジェクト：headはこの夢の具体的な場面を生かした、ユーモアのあるくだけた口調の一言で30文字以内、「〇〇の夢だからって、ぜんぶ〇〇の夢とは限らないよ〜」のような雰囲気。bodyは今日すぐにできる、かわいくて楽しい一言の厄除け処方で、くだけた口調、40文字以内。例：「あったかいお湯を一杯飲めば、不安の厄もすっと消えるよ！」）。`;
  if (lang === "zh-TW")
    return `請幫我解讀下面這個夢。\n夢境："""${dream}"""\n\nJSON 欄位：keywords（剛好 3 個關鍵象徵詞的陣列，每個 2～6 個字）, summary（象徵的摘要，1～2 句）, traditional（以傳統解夢角度，3～4 句）, psychological（以現代心理學角度，3～4 句）, hookQuestion（類似「這種夢通常會在……的時候出現。你最近是不是有什麼在意的事或煩惱呢？」的句型，前半段依夢境調整）, energy（整數）, talisman（避邪護身符文案物件：head 是結合這個夢具體場景、俏皮的口語一句話，25 字以內，語氣像「夢到○○不代表都是○○啦～」；body 是今天馬上能做、可愛又好笑的一句避邪小處方，口語語氣，30 字以內，例如：「喝杯熱水，焦慮的壞運就退散啦！」）。`;
  return `다음 꿈을 해석해 주세요.\n꿈: """${dream}"""\n\nJSON 키: keywords(핵심 상징 키워드 정확히 3개 배열, 각 2~6자), summary(상징 요약 1~2문장), traditional(전통 해몽 관점 3~4문장), psychological(현대 심리학 관점 3~4문장), hookQuestion("이 꿈은 보통 ~ 때 자주 꿉니다. 혹시 최근 신경 쓰이는 일이나 고민이 있으셨나요?" 형식, 꿈에 맞게 앞부분 맞춤), energy(정수), talisman(액막이 부적 문구 객체: head는 "OO 꿈이라고 다 같은 OO 꿈이 아냐~"처럼 이 꿈의 구체적 장면을 살린 위트 있는 반말 한마디 25자 이내, body는 오늘 바로 할 수 있는 귀엽고 유쾌한 한 줄 액막이 처방 반말 30자 이내, 예: "따뜻한 물 한 잔 마시면 불안 액운 퇴산!").`;
}

function deepPrompt(lang: SiteLang, dream: string, worry: string): string {
  if (lang === "en")
    return `Weave the symbols of this dream together with the reader's real-life worry, one to one, into a deep, prescription-style interpretation.\nDream: """${dream}"""\nReal-life worry: """${worry}"""\n\nJSON keys: title (a one-line prescription title, under 40 characters), connection (4-6 sentences on which part of the worry each symbol reflects), prescription (3-4 sentences on the prescription the subconscious is sending), advice (an array of 3 small actions to try today), energy (integer).`;
  if (lang === "ja")
    return `夢のシンボルと現実の悩みを1対1で結びつけて、処方箋のように深く読み解いてください。\n夢："""${dream}"""\n現実の悩み："""${worry}"""\n\nJSONのキー：title（処方箋のタイトルを一行で、20文字以内）, connection（夢の各シンボルが悩みのどの部分を映しているかを4〜6文）, prescription（無意識が送る処方を3〜4文）, advice（今日できる小さな行動を3つの配列）, energy（整数）。`;
  if (lang === "zh-TW")
    return `請把夢裡的象徵和現實中的煩惱一對一串起來，給一份深入、像處方箋一樣的解夢。\n夢境："""${dream}"""\n現實煩惱："""${worry}"""\n\nJSON 欄位：title（處方箋標題，一行，20 字以內）, connection（夢裡每個象徵映照出煩惱的哪個部分，4～6 句）, prescription（潛意識傳來的處方，3～4 句）, advice（今天可以做的 3 件小事，陣列）, energy（整數）。`;
  return `꿈의 상징과 현실 고민을 1:1로 엮어 심층 처방 해몽을 해 주세요.\n꿈: """${dream}"""\n현실 고민: """${worry}"""\n\nJSON 키: title(처방전 제목 한 줄, 15자 이내), connection(꿈의 각 상징이 고민의 어떤 부분을 비추는지 4~6문장), prescription(무의식이 보내는 처방 3~4문장), advice(오늘 실천할 작은 행동 3개 배열), energy(정수).`;
}

const DEEP_TITLE: Record<SiteLang, string> = {
  ko: "무의식의 처방전",
  en: "A Prescription from Your Subconscious",
  ja: "無意識からの処方箋",
  "zh-TW": "潛意識的處方箋",
};

// Privacy: inputs are used only for this call and never stored or logged.
export const interpretDream = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ dream: z.string().trim().min(5).max(1500), lang: LangSchema }).parse(d))
  .handler(async ({ data }) => {
    const r = await askJson<FirstReading>(firstPrompt(data.lang, data.dream), data.lang);
    const t = r.talisman as { head?: unknown; body?: unknown } | undefined;
    const talisman =
      t && t.head && t.body
        ? data.lang === "ko"
          ? { head: String(t.head).slice(0, 40), body: String(t.body).slice(0, 50) }
          : { head: String(t.head).slice(0, 90), body: String(t.body).slice(0, 110) }
        : null;
    return {
      talisman,
      keywords: (r.keywords ?? []).slice(0, 3).map(String),
      summary: String(r.summary ?? ""),
      traditional: String(r.traditional ?? ""),
      psychological: String(r.psychological ?? ""),
      hookQuestion: String(r.hookQuestion ?? ""),
      energy: clampEnergy(r.energy),
    } satisfies FirstReading;
  });

export const deepInterpret = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        dream: z.string().trim().min(5).max(1500),
        worry: z.string().trim().min(2).max(1500),
        lang: LangSchema,
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const r = await askJson<DeepReading>(deepPrompt(data.lang, data.dream, data.worry), data.lang);
    return {
      title: String(r.title ?? DEEP_TITLE[data.lang]),
      connection: String(r.connection ?? ""),
      prescription: String(r.prescription ?? ""),
      advice: (r.advice ?? []).slice(0, 3).map(String),
      energy: clampEnergy(r.energy),
    } satisfies DeepReading;
  });
