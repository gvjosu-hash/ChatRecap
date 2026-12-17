/**
 * ChatRecap — parser local de chats exportados de WhatsApp.
 *
 * Todo se ejecuta en el navegador: ningún dato sale del dispositivo.
 * Soporta exportaciones de iOS ("[14/02/26, 10:30:15 p.m.] Nombre: Mensaje")
 * y de Android ("14/2/26, 10:30 p. m. - Nombre: Mensaje" o "14/02/2026 22:30 - Nombre: Mensaje").
 */

export interface ParsedMessage {
  date: Date;
  sender: string;
  text: string;
  isMedia: boolean;
  isAudio: boolean;
  isDeleted: boolean;
}

export interface ParticipantStats {
  name: string;
  messages: number;
  percent: number;
  media: number;
  audios: number;
  /** Promedio de respuesta en minutos (null si nunca respondió dentro de la ventana). */
  avgResponseMin: number | null;
  responses: number;
  /** Conversaciones que inició (primer mensaje tras ≥ 6 h de silencio). */
  starts: number;
  /** Promedio de palabras por mensaje de texto. */
  avgWords: number;
}

export type RecapMode = "pareja" | "grupo";
export type TopicId = "love" | "gossip" | "plans" | "food" | "laugh";

export interface Diagnosis {
  id: string;
  emoji: string;
  title: string;
  description: string;
  traits: string[];
}

export interface ChatStats {
  version: 4;
  generatedAt: string;
  /** Año analizado (sólo mensajes de ese año) o null = todo el tiempo. */
  periodYear: number | null;
  totalMessages: number;
  firstDate: string; // ISO
  lastDate: string; // ISO
  daysElapsed: number;
  activeDays: number;
  avgPerDay: number;
  isGroup: boolean;
  participantCount: number;
  participants: ParticipantStats[];
  totalMedia: number;
  totalAudios: number;
  topMediaSender: { name: string; count: number } | null;
  topAudioSender: { name: string; count: number } | null;
  slowestResponder: { name: string; avgMin: number } | null;
  fastestResponder: { name: string; avgMin: number } | null;
  longestWait: { name: string; minutes: number; date: string } | null;
  topWords: { word: string; count: number }[];
  topEmojis: { emoji: string; count: number }[];
  totalEmojis: number;
  hourly: number[];
  peakHour: number;
  peakHourCount: number;
  nightShare: number; // 0..1 mensajes entre 0:00 y 5:59
  /** Proporción de mensajes de texto que tocan cada tema (0..1). */
  topics: Record<TopicId, number>;
  recordDay: { date: string; count: number };
  totalConversations: number;
  topStarter: { name: string; count: number; percent: number } | null;
  longestStreak: { days: number; start: string; end: string };
  /** Mensajes por día de la semana: índice 0 = lunes … 6 = domingo. */
  weekday: number[];
  peakWeekday: number;
  longestMessage: { name: string; words: number; date: string } | null;
  diagnosis: Diagnosis;
}

export class ChatParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ChatParseError";
  }
}

/* -------------------------------------------------------------------------- */
/*                                 Normalización                              */
/* -------------------------------------------------------------------------- */

export function normalizeText(raw: string): string {
  return raw
    .replace(/^\uFEFF/, "")
    .replace(/[\u202F\u00A0\u2007]/g, " ") // espacios finos / duros (iOS los usa antes de "p.m.")
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, "") // marcas de dirección invisibles
    .replace(/\r\n?/g, "\n");
}

/* -------------------------------------------------------------------------- */
/*                                   Regex                                    */
/* -------------------------------------------------------------------------- */

const DATE = String.raw`(\d{1,4})[\/.\-](\d{1,2})[\/.\-](\d{1,4})`;
const TIME = String.raw`(\d{1,2}):(\d{2})(?::(\d{2}))?`;
const MERIDIEM = String.raw`(?:\s*([ap])\.?\s?m\.?)?`;

// iOS: [14/02/26, 10:30:15 p.m.] Nombre: Mensaje
const IOS_LINE = new RegExp(String.raw`^\[${DATE},?\s+${TIME}${MERIDIEM}\]\s?(.*)$`, "i");
// Android: 14/2/26, 10:30 p. m. - Nombre: Mensaje  |  14/02/2026 22:30 - Nombre: Mensaje
const ANDROID_LINE = new RegExp(String.raw`^${DATE},?\s+${TIME}${MERIDIEM}\s*[-–]\s(.*)$`, "i");

interface RawLine {
  a: number;
  b: number;
  c: number;
  h: number;
  m: number;
  s: number;
  meridiem: string | undefined;
  rest: string;
}

function matchLine(line: string): RawLine | null {
  const match = IOS_LINE.exec(line) ?? ANDROID_LINE.exec(line);
  if (!match) return null;
  return {
    a: Number(match[1]),
    b: Number(match[2]),
    c: Number(match[3]),
    h: Number(match[4]),
    m: Number(match[5]),
    s: match[6] ? Number(match[6]) : 0,
    meridiem: match[7]?.toLowerCase(),
    rest: match[8] ?? "",
  };
}

/* -------------------------------------------------------------------------- */
/*                          Mensajes de sistema / media                       */
/* -------------------------------------------------------------------------- */

const SYSTEM_PATTERNS: RegExp[] = [
  /cifrad[oa]s? de extremo a extremo/i,
  /end-to-end encrypted/i,
  /criptografad/i,
  /cre[oó] (el )?grupo/i,
  /created (the )?group/i,
  /^te a[ñn]adi[oó]|^.{1,40} te a[ñn]adi[oó]\.?$|^.{1,40} added you\.?$/i,
  /cambi[oó] su n[uú]mero|changed (their|his|her) phone number|changed to \+?\d/i,
  /cambi[oó] (el asunto|la descripci[oó]n|el [ií]cono|la imagen) del grupo|changed (the )?(subject|group description|group icon|this group's icon)/i,
  /^.{1,40} sali[oó] del grupo\.?$|^.{1,40} left\.?$/i,
  /se uni[oó] usando el enlace|joined using this group's invite link/i,
  /activ[oó] los mensajes temporales|turned on disappearing messages/i,
  /c[oó]digo de seguridad (con|de) .* cambi[oó]|security code (with|changed)/i,
  /^(llamada (de voz|de video|de vídeo) perdida|missed (voice|video) call)/i,
];

const MEDIA_PATTERN =
  /(multimedia omitido|media omitted|imagen omitida|image omitted|video omitido|video omitted|sticker omitido|sticker omitted|gif omitido|gif omitted|documento omitido|document omitted|<adjunto:|<attached:|archivo adjunto|ubicaci[oó]n en tiempo real|\.(jpg|jpeg|png|webp|mp4|opus|pdf) \(archivo adjunto\))/i;
const AUDIO_PATTERN = /(audio omitido|audio omitted|nota de voz|voice note|-AUDIO-|\.opus|PTT-)/i;
const DELETED_PATTERN =
  /^(se elimin[oó] este mensaje\.?|eliminaste este mensaje\.?|este mensaje fue eliminado\.?|this message was deleted\.?|you deleted this message\.?|mensaje eliminado)$/i;
const EDITED_SUFFIX = /\s*<(se edit[oó] este mensaje|this message was edited|mensaje editado)\.?>\s*$/i;

/* -------------------------------------------------------------------------- */
/*                                   Parsing                                  */
/* -------------------------------------------------------------------------- */

interface PendingMessage {
  raw: RawLine;
  sender: string;
  text: string;
}

export function parseWhatsAppChat(raw: string): ParsedMessage[] {
  const text = normalizeText(raw);
  const lines = text.split("\n");
  const pending: PendingMessage[] = [];
  let current: PendingMessage | null = null;
  let currentIsSystem = false;

  for (const line of lines) {
    const parsed = matchLine(line);
    if (parsed) {
      if (current && !currentIsSystem) pending.push(current);
      const idx = parsed.rest.indexOf(": ");
      if (idx <= 0) {
        // Línea con fecha pero sin "Nombre: " → mensaje de sistema.
        current = null;
        currentIsSystem = true;
        continue;
      }
      const sender = parsed.rest.slice(0, idx).trim();
      const body = parsed.rest.slice(idx + 2);
      current = { raw: parsed, sender, text: body };
      currentIsSystem = SYSTEM_PATTERNS.some((p) => p.test(body)) && !MEDIA_PATTERN.test(body);
    } else if (current && !currentIsSystem) {
      // Mensaje multilínea: se anexa al anterior.
      current.text += "\n" + line;
    }
  }
  if (current && !currentIsSystem) pending.push(current);

  if (pending.length === 0) {
    throw new ChatParseError(
      "No encontramos mensajes en este archivo. Asegúrate de subir el .txt exportado desde WhatsApp (o el .zip que lo contiene)."
    );
  }

  // Detecta el orden de la fecha (DD/MM vs MM/DD vs AAAA/MM/DD).
  let order: "dmy" | "mdy" | "ymd" = "dmy";
  if (pending.some((p) => p.raw.a > 31)) order = "ymd";
  else {
    const firstOver12 = pending.some((p) => p.raw.a > 12);
    const secondOver12 = pending.some((p) => p.raw.b > 12);
    if (secondOver12 && !firstOver12) order = "mdy";
  }

  const messages: ParsedMessage[] = [];
  for (const p of pending) {
    const { a, b, c, m, s, meridiem } = p.raw;
    let { h } = p.raw;
    let day: number, month: number, year: number;
    if (order === "ymd") [year, month, day] = [a, b, c];
    else if (order === "mdy") [month, day, year] = [a, b, c];
    else [day, month, year] = [a, b, c];
    if (year < 100) year += 2000;
    if (meridiem === "p" && h < 12) h += 12;
    if (meridiem === "a" && h === 12) h = 0;

    const date = new Date(year, month - 1, day, h, m, s);
    if (Number.isNaN(date.getTime())) continue;

    const body = p.text.replace(EDITED_SUFFIX, "").trim();
    const isAudio = AUDIO_PATTERN.test(body);
    const isMedia = isAudio || MEDIA_PATTERN.test(body);
    messages.push({
      date,
      sender: p.sender,
      text: body,
      isMedia,
      isAudio,
      isDeleted: DELETED_PATTERN.test(body),
    });
  }

  if (messages.length === 0) {
    throw new ChatParseError("El archivo no contiene mensajes válidos de WhatsApp.");
  }
  messages.sort((x, y) => x.date.getTime() - y.date.getTime());
  return messages;
}

/* -------------------------------------------------------------------------- */
/*                                  Stopwords                                 */
/* -------------------------------------------------------------------------- */

const STOPWORDS = new Set(
  `
que de la el y a en un una unos unas es no me te se si sí por con para los las del al lo le les pero como más mas ya o u e este esta estos estas ese esa esos esas eso esto aquel aquella
mi mis tu tus su sus nos nuestro nuestra vos yo él ella ellos ellas usted ustedes nosotros
hay ha he has han haber había fue fui era eres soy son está estás estoy están estaba estar ser sea
muy mucho mucha muchos poco algo nada todo toda todos todas otro otra otros mismo
cuando donde dónde qué quién cual cuál cuanto cómo porque porqué pues entonces también tampoco aunque ni sino
sin sobre entre hasta desde hacia contra según durante tras ante bajo
así aquí allí ahí acá allá bien mal solo sólo ok okay va voy vas van ir hace hacer
tiene tengo tienes tienen tener puede puedo puedes dice dijo dije decir ver vi
le lo la qué cosa cosas vez veces hoy día dias días ahora luego después antes
the and to of in is it that you i a for on with this be are was have not but at so my me
we he she they them his her your our their what when where who how why all just like do don't dont
can will would there been from an or if as by about up out get got its it's i'm im
omitido omitida multimedia media omitted imagen audio sticker video gif documento adjunto attached
mensaje eliminado deleted message editado edited null www http https com
`
    .split(/\s+/)
    .filter(Boolean)
);

/* -------------------------------------------------------------------------- */
/*                                  Analytics                                 */
/* -------------------------------------------------------------------------- */

const EMOJI_REGEX =
  /\p{Extended_Pictographic}(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}])*(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}])*)*|[\u{1F1E6}-\u{1F1FF}]{2}/gu;

/** Agrupa variantes de risa ("jaja", "jajajaj", "JAJAJA") en una sola palabra. */
function normalizeLaugh(w: string): string {
  if (/^(?:ja){2,}j?$|^(?:aj){2,}a?$/.test(w)) return "jajaja";
  if (/^(?:ha){2,}h?$/.test(w)) return "hahaha";
  if (/^(?:je){2,}j?$/.test(w)) return "jejeje";
  return w;
}

const RESPONSE_WINDOW_MIN = 12 * 60;
const CONVERSATION_GAP_MIN = 6 * 60;

function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function topEntries(map: Map<string, number>, n: number) {
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
}

export function analyzeMessages(messages: ParsedMessage[], periodYear: number | null = null): ChatStats {
  const total = messages.length;
  const first = messages[0].date;
  const last = messages[messages.length - 1].date;

  const startOfFirst = new Date(first.getFullYear(), first.getMonth(), first.getDate());
  const startOfLast = new Date(last.getFullYear(), last.getMonth(), last.getDate());
  const daysElapsed = Math.round((startOfLast.getTime() - startOfFirst.getTime()) / 86_400_000) + 1;

  const perSender = new Map<
    string,
    { messages: number; media: number; audios: number; responseSum: number; responses: number; starts: number; words: number; textMsgs: number }
  >();
  const weekday = new Array<number>(7).fill(0);
  let totalConversations = 0;
  let longestMessage: ChatStats["longestMessage"] = null;
  const perDay = new Map<string, number>();
  const hourly = new Array<number>(24).fill(0);
  const words = new Map<string, number>();
  const emojis = new Map<string, number>();
  let totalEmojis = 0;
  let textMessages = 0;
  const topicCounts: Record<TopicId, number> = { love: 0, gossip: 0, plans: 0, food: 0, laugh: 0 };
  let totalMedia = 0;
  let totalAudios = 0;
  let longestWait: ChatStats["longestWait"] = null;

  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    let s = perSender.get(msg.sender);
    if (!s) {
      s = { messages: 0, media: 0, audios: 0, responseSum: 0, responses: 0, starts: 0, words: 0, textMsgs: 0 };
      perSender.set(msg.sender, s);
    }
    s.messages++;
    if (msg.isMedia) {
      s.media++;
      totalMedia++;
    }
    if (msg.isAudio) {
      s.audios++;
      totalAudios++;
    }

    const key = dayKey(msg.date);
    perDay.set(key, (perDay.get(key) ?? 0) + 1);
    hourly[msg.date.getHours()]++;
    weekday[(msg.date.getDay() + 6) % 7]++;

    // Inicio de conversación: primer mensaje o tras ≥ 6 h de silencio.
    if (i === 0 || msg.date.getTime() - messages[i - 1].date.getTime() >= CONVERSATION_GAP_MIN * 60_000) {
      s.starts++;
      totalConversations++;
    }

    // Tiempo de respuesta: sólo cuando cambia el remitente y la pausa es < 12 h.
    if (i > 0) {
      const prev = messages[i - 1];
      if (prev.sender !== msg.sender) {
        const diffMin = (msg.date.getTime() - prev.date.getTime()) / 60_000;
        if (diffMin >= 0 && diffMin <= RESPONSE_WINDOW_MIN) {
          s.responseSum += diffMin;
          s.responses++;
          if (!longestWait || diffMin > longestWait.minutes) {
            longestWait = { name: msg.sender, minutes: Math.round(diffMin), date: msg.date.toISOString() };
          }
        }
      }
    }

    if (msg.isMedia || msg.isDeleted) continue;

    // Emojis
    const found = msg.text.match(EMOJI_REGEX);
    if (found) {
      for (const e of found) {
        const clean = e.replace(/[\u{1F3FB}-\u{1F3FF}]/gu, "");
        emojis.set(clean, (emojis.get(clean) ?? 0) + 1);
        totalEmojis++;
      }
    }

    // Longitud del mensaje
    const wordCount = msg.text.split(/\s+/).filter(Boolean).length;
    s.words += wordCount;
    s.textMsgs++;
    if (!longestMessage || wordCount > longestMessage.words) {
      longestMessage = { name: msg.sender, words: wordCount, date: msg.date.toISOString() };
    }

    // Temas
    textMessages++;
    const lower = msg.text.toLowerCase();
    for (const id of Object.keys(TOPIC_PATTERNS) as TopicId[]) {
      if (TOPIC_PATTERNS[id].test(lower)) topicCounts[id]++;
    }

    // Palabras
    const plain = msg.text
      .toLowerCase()
      .replace(/https?:\/\/\S+/g, " ")
      .replace(EMOJI_REGEX, " ");
    for (const token of plain.split(/[^\p{L}\p{N}ñ]+/u)) {
      const w = normalizeLaugh(token);
      if (w.length < 3 || /^\d+$/.test(w) || STOPWORDS.has(w)) continue;
      words.set(w, (words.get(w) ?? 0) + 1);
    }
  }

  const participants: ParticipantStats[] = [...perSender.entries()]
    .map(([name, s]) => ({
      name,
      messages: s.messages,
      percent: (s.messages / total) * 100,
      media: s.media,
      audios: s.audios,
      avgResponseMin: s.responses > 0 ? s.responseSum / s.responses : null,
      responses: s.responses,
      starts: s.starts,
      avgWords: s.textMsgs > 0 ? s.words / s.textMsgs : 0,
    }))
    .sort((a, b) => b.messages - a.messages);

  // Para el récord de "visto" sólo consideramos a quienes respondieron varias veces.
  const responders = participants
    .filter((p) => p.avgResponseMin !== null && p.responses >= Math.min(3, Math.max(1, Math.floor(total / 50))))
    .slice(0, 8);
  const slow = [...responders].sort((a, b) => (b.avgResponseMin ?? 0) - (a.avgResponseMin ?? 0))[0];
  const fast = [...responders].sort((a, b) => (a.avgResponseMin ?? 0) - (b.avgResponseMin ?? 0))[0];

  const mediaTop = [...participants].sort((a, b) => b.media - a.media)[0];
  const audioTop = [...participants].sort((a, b) => b.audios - a.audios)[0];

  const peakHour = hourly.indexOf(Math.max(...hourly));
  const nightCount = hourly.slice(0, 6).reduce((a, b) => a + b, 0);
  const [recordKey, recordCount] = topEntries(perDay, 1)[0];

  const starter = [...participants].sort((a, b) => b.starts - a.starts)[0];

  // Racha más larga de días consecutivos con mensajes.
  const days = [...perDay.keys()].sort();
  let streak = { days: 1, start: days[0], end: days[0] };
  let runStart = days[0];
  let runLen = 1;
  for (let k = 1; k < days.length; k++) {
    const prev = new Date(`${days[k - 1]}T12:00:00`).getTime();
    const cur = new Date(`${days[k]}T12:00:00`).getTime();
    if (Math.round((cur - prev) / 86_400_000) === 1) {
      runLen++;
    } else {
      runStart = days[k];
      runLen = 1;
    }
    if (runLen > streak.days) streak = { days: runLen, start: runStart, end: days[k] };
  }

  const statsBase: Omit<ChatStats, "diagnosis"> = {
    version: 4,
    generatedAt: new Date().toISOString(),
    periodYear,
    totalMessages: total,
    firstDate: first.toISOString(),
    lastDate: last.toISOString(),
    daysElapsed,
    activeDays: perDay.size,
    avgPerDay: total / daysElapsed,
    isGroup: participants.length > 2,
    participantCount: participants.length,
    participants,
    totalMedia,
    totalAudios,
    topMediaSender: mediaTop && mediaTop.media > 0 ? { name: mediaTop.name, count: mediaTop.media } : null,
    topAudioSender: audioTop && audioTop.audios > 0 ? { name: audioTop.name, count: audioTop.audios } : null,
    slowestResponder: slow ? { name: slow.name, avgMin: slow.avgResponseMin ?? 0 } : null,
    fastestResponder: fast ? { name: fast.name, avgMin: fast.avgResponseMin ?? 0 } : null,
    longestWait,
    topWords: topEntries(words, 5).map(([word, count]) => ({ word, count })),
    topEmojis: topEntries(emojis, 3).map(([emoji, count]) => ({ emoji, count })),
    totalEmojis,
    topics: Object.fromEntries(
      (Object.keys(topicCounts) as TopicId[]).map((id) => [id, textMessages ? topicCounts[id] / textMessages : 0])
    ) as Record<TopicId, number>,
    hourly,
    peakHour,
    peakHourCount: hourly[peakHour],
    nightShare: nightCount / total,
    recordDay: { date: recordKey, count: recordCount },
    totalConversations,
    topStarter:
      starter && totalConversations > 0
        ? { name: starter.name, count: starter.starts, percent: (starter.starts / totalConversations) * 100 }
        : null,
    longestStreak: streak,
    weekday,
    peakWeekday: weekday.indexOf(Math.max(...weekday)),
    longestMessage,
  };

  return { ...statsBase, diagnosis: diagnose(statsBase, statsBase.isGroup ? "grupo" : "pareja") };
}

/* -------------------------------------------------------------------------- */
/*                                 Diagnóstico                                */
/* -------------------------------------------------------------------------- */

const TOPIC_PATTERNS: Record<TopicId, RegExp> = {
  love: /(?<![\p{L}\p{N}])(te amo|te quiero|te extraño|mi amor|amor|amorcito|bebé|bebe|cariño|corazón|guapa|guapo|hermosa|hermoso|love you|i love|babe)(?![\p{L}\p{N}])|❤|😍|🥰|😘|💕|💖|💞|🫶/u,
  gossip:
    /(?<![\p{L}\p{N}])(chisme|chismes|chismoso|chismosa|supiste|ya supieron|entérate|enterate|no manches|neta|qué crees|que crees|adivina|cuéntame|cuentame|cuenten|oigan|drama|salseo|tea|fíjate|fijate|me contaron|dicen que)(?![\p{L}\p{N}])|👀|🍿|☕/u,
  plans:
    /(?<![\p{L}\p{N}])(vamos|plan|planes|salimos|salir|quedamos|nos vemos|fiesta|viaje|reunión|reunion|carne asada|cumple|sábado|sabado|viernes|domingo|a qué hora|a que hora|dónde|donde nos)(?![\p{L}\p{N}])/u,
  food: /(?<![\p{L}\p{N}])(tacos?|pizza|comida|comer|cenar|cena|desayun\w*|almuerzo|hambre|antojo|café|cafe|pastel|helado|chela|cheve|sushi|hamburguesa)(?![\p{L}\p{N}])|🌮|🍕|🍔|☕|🍦|🍣|🍺/u,
  laugh: /(?<![\p{L}\p{N}])(ja(ja)+j?|jsjs\w*|haha\w*|jeje\w*|lol|xd)(?![\p{L}\p{N}])|😂|🤣|💀/iu,
};

type Metrics = ReturnType<typeof metricsOf>;

function metricsOf(s: Omit<ChatStats, "diagnosis">) {
  const total = s.totalMessages;
  const responses = s.participants.filter((p) => p.avgResponseMin !== null).map((p) => p.avgResponseMin as number);
  const hourShare = (from: number, to: number) => s.hourly.slice(from, to + 1).reduce((a, b) => a + b, 0) / total;
  const n = Math.max(1, s.participantCount);
  return {
    audioRatio: s.totalAudios / total,
    mediaRatio: (s.totalMedia - s.totalAudios) / total,
    avgResponse: responses.length ? responses.reduce((a, b) => a + b, 0) / responses.length : 999,
    balanceGap: s.participants.length >= 2 ? s.participants[0].percent - s.participants[1].percent : 100,
    topShare: s.participants[0]?.percent ?? 100,
    fairShare: 100 / n,
    activeRatio: s.activeDays / s.daysElapsed,
    emojiRatio: s.totalEmojis / total,
    morningShare: hourShare(5, 10),
    afternoonShare: hourShare(16, 19),
    starterShare: s.topStarter?.percent ?? 50,
    t: s.topics,
  };
}

interface Candidate extends Omit<Diagnosis, "traits"> {
  score: number;
}

function pairCandidates(s: Omit<ChatStats, "diagnosis">, m: Metrics): Candidate[] {
  const a = s.participants[0]?.name.split(/\s+/)[0] ?? "";
  const b = s.participants[1]?.name.split(/\s+/)[0] ?? "";
  const nf = (v: number) => Math.round(v).toLocaleString("es-MX");
  return [
    {
      id: "24-7",
      emoji: "🔥",
      title: "Relación 24/7",
      description: `${a} y ${b} no se sueltan: ${nf(s.avgPerDay)} mensajes al día y respuestas en minutos.`,
      score: (s.avgPerDay >= 30 ? 2.5 : 0) + (m.avgResponse < 15 ? 1.5 : 0) + (m.activeRatio > 0.8 ? 1 : 0),
    },
    {
      id: "almas",
      emoji: "💞",
      title: "Almas Gemelas del Chat",
      description: `Escriben casi lo mismo (${nf(s.participants[0]?.percent ?? 50)}% vs ${nf(s.participants[1]?.percent ?? 50)}%) y se contestan rapidísimo. Sincronía total.`,
      score: (m.balanceGap < 8 ? 2 : 0) + (m.avgResponse < 25 ? 1.5 : 0) + (m.t.love > 0.03 ? 1 : 0),
    },
    {
      id: "cursis",
      emoji: "🥰",
      title: "Cursis Oficiales",
      description: `El ${nf(m.t.love * 100)}% de sus mensajes llevan amor, corazones o un "te quiero". Diabetes nivel: chat.`,
      score: m.t.love > 0.1 ? 5 : m.t.love > 0.06 ? 3.8 : 0,
    },
    {
      id: "complices",
      emoji: "🌙",
      title: "Cómplices de Madrugada",
      description: `El ${nf(s.nightShare * 100)}% de sus mensajes son entre las 12 y las 6 a.m. Sus mejores pláticas pasan cuando todos duermen.`,
      score: s.nightShare > 0.25 ? 5 : s.nightShare > 0.15 ? 3.6 : 0,
    },
    {
      id: "podcast",
      emoji: "🎙️",
      title: "Podcast de Dos",
      description: `${s.topAudioSender?.name.split(/\s+/)[0] ?? a} lidera con ${s.topAudioSender?.count ?? 0} notas de voz. Este chat ya merece su propio Spotify.`,
      score: m.audioRatio > 0.12 ? 5 : m.audioRatio > 0.06 ? 3.5 : 0,
    },
    {
      id: "memes",
      emoji: "🤡",
      title: "Dúo de Memes",
      description: `${s.totalMedia - s.totalAudios} fotos, stickers y memes. Su lenguaje del amor es mandarse cosas graciosas.`,
      score: m.mediaRatio > 0.15 ? 4.6 : m.mediaRatio > 0.09 ? 3 : 0,
    },
    {
      id: "socios-chisme",
      emoji: "☕",
      title: "Socios del Chisme",
      description: `Si pasa algo, ${a} y ${b} se enteran primero. Su chat es el noticiero no oficial.`,
      score: m.t.gossip > 0.06 ? 4.6 : m.t.gossip > 0.035 ? 3.2 : 0,
    },
    {
      id: "planes",
      emoji: "🗓️",
      title: "Siempre Haciendo Planes",
      description: `"¿Vamos?", "¿a qué hora?", "nos vemos": el ${nf(m.t.plans * 100)}% del chat es organizar la próxima salida.`,
      score: m.t.plans > 0.12 ? 4.4 : m.t.plans > 0.08 ? 3 : 0,
    },
    {
      id: "foodies",
      emoji: "🌮",
      title: "Foodies de Corazón",
      description: `Tacos, café, antojos… el ${nf(m.t.food * 100)}% de sus mensajes son de comida. El camino al corazón sí es por el estómago.`,
      score: m.t.food > 0.1 ? 4.4 : m.t.food > 0.06 ? 3.1 : 0,
    },
    {
      id: "risas",
      emoji: "😂",
      title: "Risas Garantizadas",
      description: `El ${nf(m.t.laugh * 100)}% de los mensajes tienen un "jaja" o un 😂. Juntos todo da risa.`,
      score: m.t.laugh > 0.3 ? 4.3 : m.t.laugh > 0.2 ? 3 : 0,
    },
    {
      id: "persigue",
      emoji: "🏃",
      title: "Uno Persigue, Otro Huye",
      description: `${s.topStarter?.name.split(/\s+/)[0] ?? a} inicia el ${nf(m.starterShare)}% de las conversaciones. Alguien tiene que mover el chat, ¿no?`,
      score: m.starterShare > 72 ? 4.5 : m.balanceGap > 30 ? 3.8 : 0,
    },
    {
      id: "paloma",
      emoji: "🕊️",
      title: "Correo por Paloma Mensajera",
      description: `Respuestas promedio de ${formatMinutes(m.avgResponse)}. Aquí nadie tiene prisa, y está bien.`,
      score: m.avgResponse > 180 ? 4.5 : m.avgResponse > 90 ? 3 : 0,
    },
    {
      id: "emoji",
      emoji: "🫶",
      title: "Idioma Oficial: Emoji",
      description: `${s.totalEmojis.toLocaleString("es-MX")} emojis enviados. Las palabras sobran cuando existe ${s.topEmojis[0]?.emoji ?? "😂"}.`,
      score: m.emojiRatio > 0.6 ? 4 : m.emojiRatio > 0.4 ? 2.5 : 0,
    },
    {
      id: "estable",
      emoji: "💫",
      title: "Conexión Estable",
      description: `${a} y ${b} tienen el ritmo justo: ni mucho, ni poco. Una conversación que siempre vuelve.`,
      score: 1,
    },
  ];
}

function groupCandidates(s: Omit<ChatStats, "diagnosis">, m: Metrics): Candidate[] {
  const top = s.participants[0]?.name.split(/\s+/)[0] ?? "";
  const nf = (v: number) => Math.round(v).toLocaleString("es-MX");
  return [
    {
      id: "corporativo-chisme",
      emoji: "💼",
      title: "Corporativo del Chisme",
      description: `Una empresa seria: ${s.totalMessages.toLocaleString("es-MX")} mensajes, cero productividad y todos se enteran de todo. ${top} es el CEO.`,
      score: (m.t.gossip > 0.05 ? 4.8 : m.t.gossip > 0.025 ? 3.6 : 0) + (s.avgPerDay > 40 ? 0.5 : 0),
    },
    {
      id: "fabrica-memes",
      emoji: "🤡",
      title: "Fábrica de Memes",
      description: `${nf(s.totalMedia - s.totalAudios)} memes, fotos y stickers. La producción no para y nadie pidió calidad.`,
      score: m.mediaRatio > 0.15 ? 4.6 : m.mediaRatio > 0.09 ? 3.2 : 0,
    },
    {
      id: "radio-pasillo",
      emoji: "📻",
      title: "Radio Pasillo",
      description: `${s.totalAudios.toLocaleString("es-MX")} notas de voz. Este grupo no se lee, se escucha. ${s.topAudioSender?.name.split(/\s+/)[0] ?? top} es el locutor estrella.`,
      score: m.audioRatio > 0.1 ? 4.7 : m.audioRatio > 0.05 ? 3.3 : 0,
    },
    {
      id: "dictadura",
      emoji: "👑",
      title: "La Dictadura del Admin",
      description: `${top} escribe el ${nf(m.topShare)}% de todo. El resto sólo reacciona y obedece.`,
      score: s.participantCount >= 3 && m.topShare > 2 * m.fairShare && m.topShare > 35 ? 4.4 : 0,
    },
    {
      id: "fantasma",
      emoji: "👻",
      title: "Grupo Fantasma",
      description: `Sólo hablan ${nf(m.activeRatio * 100)}% de los días. Aparece, revive un ratito… y vuelve a desaparecer.`,
      score: m.activeRatio < 0.25 || s.avgPerDay < 2 ? 4.2 : 0,
    },
    {
      id: "buhos",
      emoji: "🦉",
      title: "Club de Búhos",
      description: `El ${nf(s.nightShare * 100)}% de los mensajes son de madrugada. Nadie en este grupo tiene horario de sueño.`,
      score: s.nightShare > 0.22 ? 4.6 : s.nightShare > 0.14 ? 3.2 : 0,
    },
    {
      id: "comite-planes",
      emoji: "🗓️",
      title: "Comité de Planes que Nunca se Cumplen",
      description: `Mil "¿y si vamos…?" y ${nf(m.t.plans * 100)}% del chat organizando. ¿Cuántos se hicieron? Mejor no preguntar.`,
      score: m.t.plans > 0.1 ? 4.3 : m.t.plans > 0.06 ? 3 : 0,
    },
    {
      id: "buenos-dias",
      emoji: "🌻",
      title: "Buenos Días con Imagen",
      description: `El ${nf(m.morningShare * 100)}% de los mensajes llegan antes de las 11 a.m., con flores y bendiciones incluidas.`,
      score: m.morningShare > 0.35 ? 4.2 + (m.mediaRatio > 0.08 ? 0.6 : 0) : 0,
    },
    {
      id: "comelones",
      emoji: "🍕",
      title: "Grupo de Comelones",
      description: `El ${nf(m.t.food * 100)}% de los mensajes son de comida. Aquí cualquier excusa es buena para pedir tacos.`,
      score: m.t.food > 0.08 ? 4.1 : m.t.food > 0.05 ? 2.8 : 0,
    },
    {
      id: "carcajadas",
      emoji: "😂",
      title: "Concierto de Carcajadas",
      description: `${nf(m.t.laugh * 100)}% de los mensajes son "jajaja". Nadie sabe de qué se ríen, pero se ríen juntos.`,
      score: m.t.laugh > 0.3 ? 4.2 : m.t.laugh > 0.2 ? 2.9 : 0,
    },
    {
      id: "democracia",
      emoji: "🤝",
      title: "Democracia Perfecta",
      description: `Todos hablan casi por igual. Un grupo sano, equilibrado y sospechosamente bien portado.`,
      score: s.participantCount >= 3 && m.topShare < 1.35 * m.fairShare ? 3.4 : 0,
    },
    {
      id: "caos",
      emoji: "🌪️",
      title: "Caos Organizado",
      description: `${s.participantCount} personas, ${s.totalMessages.toLocaleString("es-MX")} mensajes y cero orden. El grupo funciona y nadie sabe cómo.`,
      score: 1.5,
    },
  ];
}

export function diagnose(s: Omit<ChatStats, "diagnosis">, mode: RecapMode): Diagnosis {
  const m = metricsOf(s);
  const traits: string[] = [];
  if (m.activeRatio > 0.7) traits.push("Constancia nivel experto");
  if (s.nightShare > 0.12) traits.push("Búhos nocturnos");
  if (m.audioRatio > 0.06) traits.push("Fans de los audios");
  if (m.mediaRatio > 0.08) traits.push("Galería compartida");
  if (m.t.gossip > 0.03) traits.push("Chisme de calidad");
  if (m.t.love > 0.05 && mode === "pareja") traits.push("Mucho amor");
  if (m.t.laugh > 0.2) traits.push("Risa fácil");
  if (m.avgResponse < 5) traits.push("Respuestas al instante");
  if (m.balanceGap < 10 && s.participants.length >= 2 && mode === "pareja") traits.push("Balance perfecto");
  if (s.longestStreak.days >= 14) traits.push(`Racha de ${s.longestStreak.days} días`);

  const candidates = mode === "grupo" ? groupCandidates(s, m) : pairCandidates(s, m);
  const best = [...candidates].sort((x, y) => y.score - x.score)[0];
  return { id: best.id, emoji: best.emoji, title: best.title, description: best.description, traits: traits.slice(0, 3) };
}

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

export function formatMinutes(min: number): string {
  if (!Number.isFinite(min)) return "—";
  if (min < 1) return `${Math.max(1, Math.round(min * 60))} s`;
  if (min < 60) return `${Math.round(min)} min`;
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export function analyzeChatText(raw: string): ChatStats {
  return analyzeMessages(parseWhatsAppChat(raw));
}

/** Mínimo de mensajes en el año para que valga la pena un recap anual. */
const MIN_YEAR_MESSAGES = 20;

export type RecapPeriod = "all" | "year";

/** Resultado del análisis: recap de todo el chat y, si aplica, del último año. */
export interface RecapBundle {
  version: 4;
  id: string;
  /** Año del último mensaje del chat (p. ej. 2026). */
  year: number;
  all: ChatStats;
  /** Sólo mensajes de `year`; null si ese año casi no hay mensajes. */
  yearStats: ChatStats | null;
  /** true si todo el chat ya cae dentro de `year` (ambos recaps son iguales). */
  yearIsWhole: boolean;
}

export function analyzeChatBundle(raw: string): RecapBundle {
  const messages = parseWhatsAppChat(raw);
  const year = messages[messages.length - 1].date.getFullYear();
  const inYear = messages.filter((m) => m.date.getFullYear() === year);
  const yearIsWhole = inYear.length === messages.length;
  const all = analyzeMessages(messages);
  const yearStats = yearIsWhole
    ? { ...all, periodYear: year }
    : inYear.length >= MIN_YEAR_MESSAGES
      ? analyzeMessages(inYear, year)
      : null;
  return { version: 4, id: all.generatedAt, year, all, yearStats, yearIsWhole };
}

/** Extrae el .txt de un archivo .zip (exportación de iPhone / Android con multimedia). */
export async function readChatFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".txt")) return file.text();
  if (name.endsWith(".zip")) {
    const { default: JSZip } = await import("jszip");
    let zip;
    try {
      zip = await JSZip.loadAsync(file);
    } catch {
      throw new ChatParseError("No pudimos abrir el .zip. ¿Está dañado o protegido?");
    }
    const txtFiles = Object.values(zip.files).filter(
      (f) => !f.dir && f.name.toLowerCase().endsWith(".txt") && !f.name.startsWith("__MACOSX")
    );
    if (txtFiles.length === 0) {
      throw new ChatParseError("El .zip no contiene ningún archivo .txt de chat.");
    }
    const preferred = txtFiles.find((f) => /_chat\.txt$|chat/i.test(f.name)) ?? txtFiles[0];
    return preferred.async("string");
  }
  throw new ChatParseError("Formato no soportado. Sube un archivo .txt o .zip exportado desde WhatsApp.");
}
