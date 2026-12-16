"use client";

import { createContext, useContext, useEffect, useState, type ReactNode, type Ref } from "react";
import { Lock } from "lucide-react";
import { formatMinutes, type ChatStats } from "@/lib/whatsappParser";

/**
 * Las tarjetas usan unidades de contenedor (cqw) para escalar perfectamente a cualquier
 * ancho. Al exportar, html-to-image las renderiza a 1080x1920 con un pixelRatio
 * proporcional, por lo que el PNG mantiene exactamente el mismo diseño.
 */

export interface CardDefinition {
  id: string;
  index: number;
  title: string;
  kicker: string;
  gradient: string;
  accent: string;
  /** Emojis decorativos flotantes */
  stickers: string[];
  locked: boolean; // bloqueada sin pago
}

export const CARDS: CardDefinition[] = [
  {
    id: "resumen",
    index: 1,
    title: "El Resumen Total",
    kicker: "Su historia en números",
    gradient:
      "radial-gradient(circle at 85% 10%, rgba(190,242,100,0.55), transparent 45%), radial-gradient(circle at 0% 100%, rgba(16,185,129,0.6), transparent 55%), linear-gradient(160deg, #022c22 0%, #047857 48%, #22c55e 78%, #a3e635 100%)",
    accent: "#bef264",
    stickers: ["💬", "✨", "💚"],
    locked: false,
  },
  {
    id: "balance",
    index: 2,
    title: "El Balance del Chat",
    kicker: "¿Quién escribe más?",
    gradient:
      "radial-gradient(circle at 10% 15%, rgba(244,114,182,0.55), transparent 45%), radial-gradient(circle at 100% 90%, rgba(217,70,239,0.6), transparent 50%), linear-gradient(165deg, #3b0764 0%, #86198f 45%, #c026d3 75%, #f472b6 100%)",
    accent: "#f9a8d4",
    stickers: ["💜", "⚖️", "✨"],
    locked: false,
  },
  {
    id: "visto",
    index: 3,
    title: "El Rey del Visto",
    kicker: "Tiempos de respuesta",
    gradient:
      "radial-gradient(circle at 90% 5%, rgba(34,211,238,0.6), transparent 45%), radial-gradient(circle at 0% 95%, rgba(59,130,246,0.55), transparent 50%), linear-gradient(170deg, #0b1354 0%, #1d4ed8 50%, #0ea5e9 80%, #22d3ee 100%)",
    accent: "#67e8f9",
    stickers: ["👀", "⏳", "💙"],
    locked: true,
  },
  {
    id: "diccionario",
    index: 4,
    title: "Tu Diccionario",
    kicker: "Lo que más dicen",
    gradient:
      "radial-gradient(circle at 0% 0%, rgba(251,113,133,0.55), transparent 45%), radial-gradient(circle at 100% 100%, rgba(251,146,60,0.6), transparent 55%), linear-gradient(160deg, #431407 0%, #c2410c 45%, #f97316 72%, #fb7185 100%)",
    accent: "#fed7aa",
    stickers: ["😂", "🔤", "🧡"],
    locked: true,
  },
  {
    id: "vampiro",
    index: 5,
    title: "Horario Vampiro",
    kicker: "Cuándo hablan",
    gradient:
      "radial-gradient(circle at 100% 0%, rgba(167,139,250,0.55), transparent 45%), radial-gradient(circle at 0% 100%, rgba(99,102,241,0.6), transparent 55%), linear-gradient(165deg, #0f0a2e 0%, #312e81 45%, #4f46e5 75%, #a78bfa 100%)",
    accent: "#c4b5fd",
    stickers: ["🦇", "🌙", "⭐"],
    locked: true,
  },
  {
    id: "diagnostico",
    index: 6,
    title: "El Diagnóstico Final",
    kicker: "Su arquetipo",
    gradient:
      "radial-gradient(circle at 15% 10%, rgba(253,224,71,0.6), transparent 45%), radial-gradient(circle at 100% 100%, rgba(245,158,11,0.6), transparent 55%), linear-gradient(160deg, #451a03 0%, #b45309 45%, #f59e0b 75%, #fde047 100%)",
    accent: "#fef08a",
    stickers: ["🔮", "✨", "💛"],
    locked: true,
  },
];

const nf = new Intl.NumberFormat("es-MX");
const nf1 = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 });

function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  // Las fechas "YYYY-MM-DD" se interpretan en hora local.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00`) : new Date(iso);
  return d.toLocaleDateString("es-MX", opts).replace(/\./g, "");
}

function formatHour(h: number) {
  return `${String(h).padStart(2, "0")}:00`;
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function firstName(name: string) {
  return name.split(/\s+/)[0] ?? name;
}

/* ------------------------------ Animaciones ------------------------------ */

const AnimateContext = createContext(false);
/** Tiempo (s) controlado externamente: lo usa la grabación de video para avanzar cuadro por cuadro. */
const TimeContext = createContext<number | null>(null);

/** Número que "cuenta" desde 0 cuando la tarjeta se anima. Sin animación muestra el valor final. */
function CountUp({ value, decimals = 0, delay = 350, duration = 1300 }: { value: number; decimals?: number; delay?: number; duration?: number }) {
  const animate = useContext(AnimateContext);
  const time = useContext(TimeContext);
  const [current, setCurrent] = useState(animate ? 0 : value);
  const controlled = time !== null;

  useEffect(() => {
    if (!animate || controlled) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - start - delay) / duration));
      setCurrent(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animate, controlled, value, delay, duration]);

  let shown = animate ? current : value;
  if (animate && controlled) {
    const p = Math.min(1, Math.max(0, (time * 1000 - delay) / duration));
    shown = value * (1 - Math.pow(1 - p, 3));
  }
  return <>{decimals > 0 ? nf1.format(Number(shown.toFixed(decimals))) : nf.format(Math.round(shown))}</>;
}

// Zonas libres de texto: esquina del título y hueco del encabezado.
const STICKER_SPOTS = [
  { top: "10.5%", right: "6%", size: "11cqw", rotate: 12, delay: 0.5 },
  { top: "3.4%", right: "30%", size: "5.5cqw", rotate: -12, delay: 0.75 },
];

interface StoryCardProps {
  card: CardDefinition;
  stats: ChatStats;
  isUnlocked: boolean;
  /** Reproduce las animaciones (tarjeta activa). En falso se muestra el estado final (export). */
  animate?: boolean;
  /** Si se define, los contadores siguen este tiempo (segundos) en lugar del reloj real. */
  time?: number | null;
  ref?: Ref<HTMLDivElement>;
}

export default function StoryCard({ card, stats, isUnlocked, animate = false, time = null, ref }: StoryCardProps) {
  const blurred = card.locked && !isUnlocked;
  const watermark = !isUnlocked;

  return (
    <div className="@container relative aspect-[9/16] w-full select-none">
      <div
        ref={ref}
        data-card={card.id}
        className="absolute inset-0 overflow-hidden rounded-[6cqw] text-white"
        style={{ backgroundImage: card.gradient, backgroundColor: "#09090b", fontFamily: "var(--font-display), system-ui, sans-serif" }}
      >
        <TimeContext.Provider value={time}>
        <AnimateContext.Provider value={animate && !blurred}>
        {/* La key reinicia las animaciones CSS cada vez que la tarjeta se vuelve activa. */}
        <div key={animate ? "anim" : "static"} className={`absolute inset-0 ${animate && !blurred ? "story-anim" : ""}`}>
        {/* Stickers decorativos */}
        <div aria-hidden className={`pointer-events-none absolute inset-0 ${blurred ? "blur-md" : ""}`}>
          {card.stickers.slice(0, STICKER_SPOTS.length).map((emoji, i) => {
            const spot = STICKER_SPOTS[i];
            return (
              <span
                key={i}
                className="a-sticker absolute leading-none"
                style={{
                  top: spot.top,
                  right: spot.right,
                  fontSize: spot.size,
                  rotate: `${spot.rotate}deg`,
                  opacity: 0.9,
                  animationDelay: `${spot.delay}s, ${spot.delay + 0.7}s`,
                }}
              >
                {emoji}
              </span>
            );
          })}
        </div>
        <div className={`relative flex h-full flex-col p-[7cqw] ${blurred ? "blur-md" : ""}`} aria-hidden={blurred}>
          {/* Encabezado */}
          <div className="a-up flex items-center justify-between text-[3.4cqw] font-semibold tracking-wide uppercase">
            <span className="flex items-center gap-[1.6cqw]">
              <span className="grid size-[6cqw] place-items-center rounded-[1.8cqw] bg-white text-[3.6cqw] font-black text-black">C</span>
              ChatRecap
            </span>
            <span className="rounded-full bg-black/25 px-[2.6cqw] py-[1cqw] text-[3cqw]">0{card.index} / 06</span>
          </div>

          <div className="mt-[8cqw]">
            <p className="a-up text-[3.8cqw] font-semibold tracking-[0.2em] uppercase" style={{ color: card.accent, animationDelay: "0.1s" }}>
              {card.kicker}
            </p>
            <h3 className="a-pop mt-[1.5cqw] text-[9.5cqw] leading-[0.95] font-black tracking-tight" style={{ animationDelay: "0.18s" }}>
              {card.title}
            </h3>
          </div>

          <div className="mt-[6cqw] flex min-h-0 flex-1 flex-col overflow-hidden">
            <CardBody id={card.id} stats={stats} accent={card.accent} />
          </div>

          {/* Pie */}
          <div className="a-fade mt-[4cqw] flex items-end justify-between text-[3cqw] text-white/75" style={{ animationDelay: "1s" }}>
            <span>
              {formatDate(stats.firstDate)} — {formatDate(stats.lastDate)}
            </span>
            {watermark && <span className="font-semibold tracking-wide text-white/60">chatrecap.app</span>}
          </div>
        </div>
        </div>
        </AnimateContext.Provider>
        </TimeContext.Provider>

        {blurred && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-[3cqw] bg-black/35 p-[10cqw] text-center">
            <div className="grid size-[18cqw] place-items-center rounded-full border border-white/30 bg-white/15 shadow-2xl">
              <Lock className="size-[8cqw]" strokeWidth={2.4} />
            </div>
            <p className="text-[6.5cqw] leading-tight font-black">{card.title}</p>
            <p className="text-[3.8cqw] text-white/80">Tus datos reales están listos. Desbloquéala para verla completa.</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function BigStat({ value, label, accent }: { value: ReactNode; label: string; accent?: string }) {
  return (
    <div className="rounded-[4cqw] bg-black/20 p-[4.5cqw]">
      <p className="text-[10cqw] leading-none font-black tracking-tight" style={accent ? { color: accent } : undefined}>
        {value}
      </p>
      <p className="mt-[1.5cqw] text-[3.6cqw] font-medium text-white/80">{label}</p>
    </div>
  );
}

function CardBody({ id, stats, accent }: { id: string; stats: ChatStats; accent: string }) {
  switch (id) {
    case "resumen":
      return (
        <div className="a-stagger flex flex-1 flex-col justify-between">
          <div>
            <p className="text-[24cqw] leading-[0.85] font-black tracking-tighter">
              <CountUp value={stats.totalMessages} />
            </p>
            <p className="mt-[2cqw] text-[5.5cqw] font-bold">mensajes enviados</p>
            <p className="mt-[1cqw] text-[3.8cqw] text-white/80">
              desde el {formatDate(stats.firstDate, { day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-[3cqw]">
            <BigStat value={<CountUp value={stats.daysElapsed} delay={600} />} label="días de historia" accent={accent} />
            <BigStat value={<CountUp value={stats.avgPerDay} decimals={1} delay={700} />} label="mensajes por día" accent={accent} />
            <div className="col-span-2 rounded-[4cqw] bg-black/20 px-[4.5cqw] py-[3.5cqw] text-[3.8cqw]">
              Hablaron <b>{nf.format(stats.activeDays)}</b> de {nf.format(stats.daysElapsed)} días (
              {Math.round((stats.activeDays / stats.daysElapsed) * 100)}%)
            </div>
          </div>
        </div>
      );

    case "balance": {
      const top = stats.participants.slice(0, stats.isGroup ? 3 : 2);
      const colors = ["#ffffff", accent, "#fde68a"];
      return (
        <div className="a-stagger flex flex-1 flex-col justify-between gap-[4cqw]">
          {!stats.isGroup && top.length === 2 ? (
            <div>
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[15cqw] leading-none font-black"><CountUp value={Math.round(top[0].percent)} />%</p>
                  <p className="mt-[1cqw] truncate text-[4.5cqw] font-bold">{firstName(top[0].name)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[15cqw] leading-none font-black" style={{ color: accent }}>
                    <CountUp value={Math.round(top[1].percent)} />%
                  </p>
                  <p className="mt-[1cqw] truncate text-[4.5cqw] font-bold">{firstName(top[1].name)}</p>
                </div>
              </div>
              <div className="mt-[4cqw] flex h-[6cqw] overflow-hidden rounded-full bg-black/25">
                <div className="a-grow-x h-full bg-white" style={{ width: `${top[0].percent}%`, animationDelay: "0.45s" }} />
                <div className="a-grow-x h-full" style={{ width: `${top[1].percent}%`, backgroundColor: accent, animationDelay: "0.75s" }} />
              </div>
              <p className="mt-[3cqw] text-[3.8cqw] text-white/85">
                {nf.format(top[0].messages)} vs {nf.format(top[1].messages)} mensajes
              </p>
            </div>
          ) : (
            <div className="space-y-[3.5cqw]">
              <p className="text-[3.8cqw] text-white/80">Top 3 de {stats.participantCount} participantes</p>
              {top.map((p, i) => (
                <div key={p.name}>
                  <div className="flex items-baseline justify-between text-[4.5cqw] font-bold">
                    <span className="truncate pr-[2cqw]">
                      {i + 1}. {p.name}
                    </span>
                    <span className="text-[6cqw] font-black"><CountUp value={Math.round(p.percent)} delay={400 + i * 150} />%</span>
                  </div>
                  <div className="mt-[1.2cqw] h-[3.5cqw] overflow-hidden rounded-full bg-black/25">
                    <div
                      className="a-grow-x h-full rounded-full"
                      style={{ width: `${Math.max(3, p.percent)}%`, backgroundColor: colors[i], animationDelay: `${0.45 + i * 0.15}s` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-[3cqw]">
            <div className="min-w-0 rounded-[4cqw] bg-black/20 p-[4cqw]">
              <p className="text-[3cqw] font-semibold tracking-wider text-white/75 uppercase">📸 Más multimedia</p>
              <p className="mt-[1.5cqw] truncate text-[5.5cqw] font-black">{stats.topMediaSender ? firstName(stats.topMediaSender.name) : "Nadie"}</p>
              <p className="mt-[0.5cqw] text-[3.3cqw] leading-snug text-white/80">
                {nf.format(stats.topMediaSender?.count ?? 0)} de {nf.format(stats.totalMedia)} archivos
              </p>
            </div>
            <div className="min-w-0 rounded-[4cqw] bg-black/20 p-[4cqw]">
              <p className="text-[3cqw] font-semibold tracking-wider text-white/75 uppercase">🎙️ Más audios</p>
              <p className="mt-[1.5cqw] truncate text-[5.5cqw] font-black">{stats.topAudioSender ? firstName(stats.topAudioSender.name) : "Nadie"}</p>
              <p className="mt-[0.5cqw] text-[3.3cqw] leading-snug text-white/80">
                {nf.format(stats.topAudioSender?.count ?? 0)} de {nf.format(stats.totalAudios)} notas de voz
              </p>
            </div>
          </div>
        </div>
      );
    }

    case "visto": {
      const list = stats.participants.filter((p) => p.avgResponseMin !== null).slice(0, 3);
      const slow = stats.slowestResponder;
      return (
        <div className="a-stagger flex flex-1 flex-col justify-between gap-[4cqw]">
          <div className="rounded-[5cqw] bg-black/25 p-[5cqw]">
            <p className="text-[3.4cqw] font-semibold tracking-wider uppercase" style={{ color: accent }}>
              👑 Corona del visto
            </p>
            <p className="mt-[1.5cqw] truncate text-[11cqw] leading-none font-black">{slow ? firstName(slow.name) : "—"}</p>
            <p className="mt-[2cqw] text-[4cqw] text-white/85">
              tarda en promedio <b className="text-white">{slow ? formatMinutes(slow.avgMin) : "—"}</b> en responder
            </p>
          </div>

          <div className="space-y-[2.5cqw]">
            {list.map((p) => (
              <div key={p.name} className="flex items-center justify-between rounded-[3.5cqw] bg-white/10 px-[4.5cqw] py-[3cqw]">
                <span className="truncate pr-[2cqw] text-[4.4cqw] font-bold">{p.name}</span>
                <span className="text-[5.5cqw] font-black whitespace-nowrap">{formatMinutes(p.avgResponseMin ?? 0)}</span>
              </div>
            ))}
          </div>

          {stats.longestWait && (
            <div className="rounded-[4cqw] border border-white/25 p-[4.5cqw]">
              <p className="text-[3.4cqw] font-semibold tracking-wider text-white/75 uppercase">⏳ Récord de tardanza</p>
              <p className="mt-[1cqw] text-[4.2cqw] leading-snug">
                <b>{firstName(stats.longestWait.name)}</b> tardó <b style={{ color: accent }}>{formatMinutes(stats.longestWait.minutes)}</b> en
                responder el {formatDate(stats.longestWait.date, { day: "numeric", month: "long" })}
              </p>
            </div>
          )}
        </div>
      );
    }

    case "diccionario": {
      const max = stats.topWords[0]?.count ?? 1;
      return (
        <div className="a-stagger flex flex-1 flex-col justify-between gap-[4cqw]">
          <div className="space-y-[2.2cqw]">
            {stats.topWords.length === 0 && <p className="text-[4.5cqw]">No hay suficientes palabras todavía.</p>}
            {stats.topWords.map((w, i) => (
              <div key={w.word} className="a-slide relative overflow-hidden rounded-[3.5cqw] bg-black/20" style={{ animationDelay: `${0.35 + i * 0.12}s` }}>
                <div
                  className="a-grow-x absolute inset-y-0 left-0 bg-white/15"
                  style={{ width: `${(w.count / max) * 100}%`, animationDelay: `${0.5 + i * 0.12}s` }}
                />
                <div className="relative flex items-center justify-between px-[4cqw] py-[2.6cqw]">
                  <span className="truncate pr-[2cqw] text-[6cqw] font-black">
                    <span className="mr-[2cqw] text-[4cqw]" style={{ color: accent }}>
                      #{i + 1}
                    </span>
                    {w.word}
                  </span>
                  <span className="text-[3.8cqw] font-semibold text-white/85">{nf.format(w.count)}×</span>
                </div>
              </div>
            ))}
          </div>

          <div>
            <p className="text-[3.4cqw] font-semibold tracking-wider text-white/80 uppercase">Top emojis</p>
            <div className="mt-[2cqw] grid grid-cols-3 gap-[3cqw]">
              {(stats.topEmojis.length ? stats.topEmojis : [{ emoji: "🤐", count: 0 }]).map((e, i) => (
                <div key={e.emoji} className="flex flex-col items-center rounded-[4cqw] bg-black/20 py-[3cqw]">
                  <span className="a-bounce text-[15cqw] leading-none" style={{ animationDelay: `${1 + i * 0.15}s, ${1.7 + i * 0.25}s` }}>
                    {e.emoji}
                  </span>
                  <span className="mt-[1.5cqw] text-[3.6cqw] font-bold">{nf.format(e.count)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    case "vampiro": {
      const max = Math.max(1, ...stats.hourly);
      return (
        <div className="a-stagger flex flex-1 flex-col justify-between gap-[4cqw]">
          <div>
            <p className="text-[3.8cqw] text-white/80">Hora pico</p>
            <p className="text-[19cqw] leading-none font-black tracking-tighter">{formatHour(stats.peakHour)}</p>
            <p className="mt-[1cqw] text-[3.8cqw] text-white/85">
              {nf.format(stats.peakHourCount)} mensajes a esa hora · {Math.round(stats.nightShare * 100)}% de madrugada
            </p>
          </div>

          <div className="rounded-[4cqw] bg-black/25 p-[4cqw]">
            <div className="flex h-[30cqw] items-end gap-[0.7cqw]">
              {stats.hourly.map((v, h) => (
                <div
                  key={h}
                  className="a-grow-y flex-1 rounded-t-[0.8cqw]"
                  style={{
                    height: `${Math.max(3, (v / max) * 100)}%`,
                    backgroundColor: h === stats.peakHour ? accent : "rgba(255,255,255,0.45)",
                    animationDelay: `${0.5 + h * 0.035}s`,
                  }}
                />
              ))}
            </div>
            <div className="mt-[1.5cqw] flex justify-between text-[2.8cqw] text-white/70">
              <span>0h</span>
              <span>6h</span>
              <span>12h</span>
              <span>18h</span>
              <span>23h</span>
            </div>
          </div>

          <div className="rounded-[4cqw] border border-white/25 p-[4.5cqw]">
            <p className="text-[3.4cqw] font-semibold tracking-wider text-white/75 uppercase">📅 Día récord</p>
            <p className="mt-[1cqw] text-[6.5cqw] leading-tight font-black">
              {capitalize(formatDate(stats.recordDay.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))}
            </p>
            <p className="text-[3.8cqw] text-white/85">
              <b style={{ color: accent }}><CountUp value={stats.recordDay.count} delay={900} /></b> mensajes en un solo día
            </p>
          </div>
        </div>
      );
    }

    case "diagnostico": {
      const d = stats.diagnosis;
      return (
        <div className="a-stagger flex flex-1 flex-col justify-between gap-[4cqw]">
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <span className="a-wiggle text-[30cqw] leading-none" style={{ animationDelay: "0.35s, 1.1s" }}>
              {d.emoji}
            </span>
            <p className="mt-[4cqw] text-[11cqw] leading-[0.95] font-black tracking-tight">{d.title}</p>
            <p className="mt-[4cqw] text-[4.3cqw] leading-snug text-white/90">{d.description}</p>
          </div>
          {d.traits.length > 0 && (
            <div className="flex flex-wrap justify-center gap-[2cqw]">
              {d.traits.map((t) => (
                <span key={t} className="rounded-full bg-black/25 px-[3.5cqw] py-[1.6cqw] text-[3.4cqw] font-semibold">
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      );
    }

    default:
      return null;
  }
}
