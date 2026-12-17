"use client";

import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import {
  AlertCircle,
  Apple,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileArchive,
  Loader2,
  Lock,
  GraduationCap,
  Heart,
  PartyPopper,
  MessageCircleHeart,
  MessageSquare,
  PlayCircle,
  ServerOff,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UploadCloud,
  UserX,
  Users,
  X,
  Zap,
} from "lucide-react";
import CardsCarousel from "@/components/CardsCarousel";
import HeroPreview from "@/components/HeroPreview";
import { CARDS } from "@/components/StoryCard";
import Tutorial, { TUTORIAL_KEY } from "@/components/Tutorial";
import { analyzeChatText, ChatParseError, readChatFile, type ChatStats } from "@/lib/whatsappParser";
import { generateGroupSampleChat, generateSampleChat } from "@/lib/sampleChat";
import { defaultMode, type RecapMode } from "@/components/StoryCard";

const STORAGE_KEY = "chatrecap_data";
const PRICE_LABEL = "$49 MXN";
const MAX_FILE_MB = 200;
/**
 * Modo prueba: todo desbloqueado y sin restricciones (por defecto, activo).
 * Para activar el cobro, define NEXT_PUBLIC_FREE_MODE=false.
 */
const FREE_MODE = process.env.NEXT_PUBLIC_FREE_MODE !== "false";

function loadStoredStats(): ChatStats | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ChatStats;
    return parsed && parsed.version === 3 && Array.isArray(parsed.participants) ? parsed : null;
  } catch {
    return null;
  }
}

export default function Home() {
  const [stats, setStats] = useState<ChatStats | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Lee localStorage + ?unlocked=true (al volver de la pasarela de pago).
  const syncFromStorageAndUrl = useCallback(() => {
    const stored = loadStoredStats();
    const params = new URLSearchParams(window.location.search);
    setStats(stored);
    setIsUnlocked(params.get("unlocked") === "true" && stored !== null);
    setHydrated(true);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza con localStorage/URL (sólo existen en el cliente)
    syncFromStorageAndUrl();
  }, [syncFromStorageAndUrl]);

  // Tutorial automático en la primera visita.
  useEffect(() => {
    if (localStorage.getItem(TUTORIAL_KEY)) return;
    const t = setTimeout(() => setShowTutorial(true), 900);
    return () => clearTimeout(t);
  }, []);

  const closeTutorial = useCallback(() => {
    localStorage.setItem(TUTORIAL_KEY, "1");
    setShowTutorial(false);
  }, []);

  // Modo demo: simula el redirect de la pasarela hacia /?unlocked=true.
  const simulatePayment = () => {
    window.history.pushState(null, "", "/?unlocked=true");
    setShowDemoModal(false);
    syncFromStorageAndUrl();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const finishAnalysis = useCallback((text: string) => {
    const result = analyzeChatText(text);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
    setStats(result);
    setIsUnlocked(false);
    // Un nuevo chat empieza bloqueado: limpia ?unlocked de la URL.
    if (window.location.search) window.history.replaceState(null, "", "/");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      setError(null);
      const name = file.name.toLowerCase();
      if (!name.endsWith(".txt") && !name.endsWith(".zip")) {
        setError("Formato no válido. Sube el archivo .txt o .zip que exporta WhatsApp.");
        return;
      }
      if (file.size > MAX_FILE_MB * 1024 * 1024) {
        setError(`El archivo pesa más de ${MAX_FILE_MB} MB. Exporta el chat "sin archivos" e inténtalo de nuevo.`);
        return;
      }
      setLoading(true);
      try {
        const text = await readChatFile(file);
        // Cede un frame para que se pinte el estado de carga antes del análisis.
        await new Promise((r) => setTimeout(r, 30));
        finishAnalysis(text);
      } catch (e) {
        setError(e instanceof ChatParseError ? e.message : "Ocurrió un error al leer el archivo. Verifica que sea una exportación de WhatsApp.");
      } finally {
        setLoading(false);
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [finishAnalysis]
  );

  const loadSample = async (kind: RecapMode = "pareja") => {
    setError(null);
    setLoading(true);
    await new Promise((r) => setTimeout(r, 350));
    try {
      finishAnalysis(kind === "grupo" ? generateGroupSampleChat() : generateSampleChat());
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    localStorage.removeItem(STORAGE_KEY);
    setStats(null);
    setIsUnlocked(false);
    setError(null);
    window.history.replaceState(null, "", "/");
    window.scrollTo({ top: 0 });
  };

  const handleBuy = () => {
    const link = process.env.NEXT_PUBLIC_PAYMENT_LINK;
    if (link) {
      window.location.href = link;
    } else {
      setShowDemoModal(true);
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden">
      {/* Fondo: aurora + cuadrícula */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="grid-bg absolute inset-x-0 top-0 h-[900px]" />
        <div className="aurora-blob absolute -top-48 -left-32 size-[520px] rounded-full bg-emerald-500/20 blur-[120px]" />
        <div className="aurora-blob absolute -top-24 right-[-120px] size-[560px] rounded-full bg-fuchsia-600/20 blur-[130px] [animation-delay:-6s]" />
        <div className="aurora-blob absolute top-[420px] left-1/3 size-[460px] rounded-full bg-cyan-500/10 blur-[120px] [animation-delay:-12s]" />
      </div>

      <header className="sticky top-0 z-30 border-b border-white/5 bg-[#09090b]/70 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-3.5">
          <button type="button" onClick={stats ? reset : undefined} className="flex items-center gap-2.5" aria-label="ChatRecap inicio">
            <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 via-fuchsia-500 to-amber-400 shadow-lg shadow-fuchsia-500/25">
              <MessageCircleHeart className="size-5 text-white" strokeWidth={2.5} />
            </span>
            <span className="font-heading text-xl font-extrabold tracking-tight text-white">ChatRecap</span>
          </button>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 md:inline-flex">
              <ShieldCheck className="size-3.5" />
              100% Privado • Procesamiento Local
            </span>
            <button
              type="button"
              onClick={() => setShowTutorial(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-sm font-semibold text-zinc-200 transition hover:bg-white/10"
            >
              <GraduationCap className="size-4 text-fuchsia-300" /> Tutorial
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-5 pb-40">
        {!hydrated ? (
          <div className="grid min-h-[60vh] place-items-center">
            <Loader2 className="size-8 animate-spin text-zinc-600" />
          </div>
        ) : stats ? (
          <ResultsView key={stats.generatedAt} stats={stats} isUnlocked={FREE_MODE || isUnlocked} onReset={reset} onBuy={handleBuy} />
        ) : (
          <>
            {/* HERO */}
            <section className="grid items-center gap-6 pt-8 sm:pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pt-16">
              <div className="animate-float-in text-center lg:text-left">
                <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-300 ring-1 ring-white/10 md:hidden">
                  <ShieldCheck className="size-3.5 text-emerald-300" /> 100% privado · se procesa en tu dispositivo
                </p>
                <p className="mb-5 hidden items-center gap-2 rounded-full bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-300 ring-1 ring-white/10 md:inline-flex">
                  <Sparkles className="size-3.5 text-amber-300" /> Tu Wrapped de WhatsApp · 8 historias en PNG y video
                </p>
                <h1 className="font-heading text-[2.7rem] leading-[1] font-extrabold tracking-tight text-white sm:text-6xl lg:text-[4.2rem]">
                  Tu chat de WhatsApp,{" "}
                  <span className="text-shimmer bg-gradient-to-r from-emerald-300 via-fuchsia-400 via-60% to-amber-300 bg-clip-text text-transparent">
                    convertido en historia.
                  </span>
                </h1>
                <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-zinc-400 sm:text-lg lg:mx-0">
                  Descubre quién escribe más, quién deja en visto, sus palabras favoritas y a qué hora nunca duermen. Sin cuentas, sin
                  servidores: tu chat nunca sale de tu dispositivo.
                </p>

                {/* Zona de carga */}
                <div
                  className={`mt-8 rounded-[28px] p-[1.5px] transition ${
                    dragging
                      ? "bg-gradient-to-r from-emerald-400 to-lime-300"
                      : error
                        ? "bg-rose-500/60"
                        : "bg-gradient-to-r from-emerald-400/60 via-fuchsia-500/60 to-amber-400/60"
                  }`}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => !loading && inputRef.current?.click()}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={onDrop}
                    className={`group cursor-pointer rounded-[26.5px] px-6 py-7 transition sm:px-8 ${
                      dragging ? "bg-emerald-950/90" : "bg-zinc-950/90 hover:bg-zinc-900/90"
                    }`}
                  >
                    <input
                      ref={inputRef}
                      type="file"
                      accept=".txt,.zip,text/plain,application/zip"
                      className="hidden"
                      onChange={(e) => void handleFile(e.target.files?.[0])}
                    />
                    {loading ? (
                      <div className="flex flex-col items-center gap-3 py-3">
                        <Loader2 className="size-10 animate-spin text-emerald-400" />
                        <p className="font-semibold text-white">Analizando tu chat…</p>
                        <p className="text-sm text-zinc-500">Esto ocurre 100% en tu dispositivo</p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-4 sm:flex-row sm:text-left">
                        <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 shadow-lg shadow-emerald-500/30 transition group-hover:scale-110 group-hover:-rotate-6">
                          <UploadCloud className="size-7 text-white" />
                        </div>
                        <div className="flex-1">
                          <p className="text-lg font-semibold text-white">
                            {dragging ? "¡Suéltalo aquí!" : "Arrastra tu chat o elige un archivo"}
                          </p>
                          <p className="mt-0.5 flex items-center justify-center gap-1.5 text-sm text-zinc-500 sm:justify-start">
                            <FileArchive className="hidden size-4 shrink-0 sm:block" /> .txt (Android) o .zip (iPhone) exportado desde WhatsApp
                          </p>
                        </div>
                        <span className="hidden rounded-full bg-white px-4 py-2 text-sm font-bold text-black transition group-hover:bg-zinc-200 sm:inline">
                          Subir
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {error && (
                  <div role="alert" className="mt-4 flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-left text-sm text-rose-200">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row lg:justify-start">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => loadSample("pareja")}
                      disabled={loading}
                      className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 font-semibold text-black shadow-lg shadow-white/10 transition hover:-translate-y-0.5 hover:bg-zinc-100 disabled:opacity-50"
                    >
                      <Heart className="size-4 text-rose-500" /> Ejemplo pareja
                    </button>
                    <button
                      type="button"
                      onClick={() => loadSample("grupo")}
                      disabled={loading}
                      className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 font-semibold text-black shadow-lg shadow-white/10 transition hover:-translate-y-0.5 hover:bg-zinc-100 disabled:opacity-50"
                    >
                      <PartyPopper className="size-4 text-amber-500" /> Ejemplo grupo
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowTutorial(true)}
                    className="inline-flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 hover:text-white"
                  >
                    <PlayCircle className="size-4 text-fuchsia-300" /> ¿Cómo funciona? Ver tutorial
                  </button>
                </div>

                <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-zinc-500 lg:justify-start">
                  {[
                    { icon: ServerOff, text: "Sin servidores" },
                    { icon: UserX, text: "Sin cuentas" },
                    { icon: Zap, text: "Listo en segundos" },
                  ].map(({ icon: Icon, text }) => (
                    <span key={text} className="inline-flex items-center gap-1.5">
                      <Icon className="size-3.5 text-emerald-400" /> {text}
                    </span>
                  ))}
                </div>
              </div>

              <div className="animate-float-in [animation-delay:150ms]">
                <HeroPreview />
              </div>
            </section>

            {/* CÓMO FUNCIONA */}
            <section className="mt-20 sm:mt-28">
              <SectionTitle kicker="Cómo funciona" title="Tres pasos y listo" />
              <div className="mt-10 grid gap-4 sm:grid-cols-3">
                {[
                  { icon: Smartphone, title: "Exporta", text: "En WhatsApp: Exportar chat → Sin archivos.", color: "from-emerald-400 to-teal-500" },
                  { icon: UploadCloud, title: "Sube", text: "Arrastra el .txt o .zip. Se analiza en tu navegador.", color: "from-cyan-400 to-blue-500" },
                  { icon: Share2, title: "Comparte", text: "Descarga tus historias en PNG o video animado.", color: "from-fuchsia-500 to-amber-400" },
                ].map(({ icon: Icon, title, text, color }, i) => (
                  <div
                    key={title}
                    className="group relative overflow-hidden rounded-3xl border border-white/5 bg-zinc-900/50 p-6 transition hover:-translate-y-1 hover:border-white/10"
                  >
                    <span className="absolute top-4 right-5 font-heading text-6xl font-extrabold text-white/[0.04]">0{i + 1}</span>
                    <span className={`grid size-11 place-items-center rounded-2xl bg-gradient-to-br ${color} shadow-lg`}>
                      <Icon className="size-5 text-white" />
                    </span>
                    <p className="font-heading mt-4 text-xl font-bold text-white">{title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-zinc-400">{text}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => setShowTutorial(true)}
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 px-5 py-2.5 text-sm font-semibold text-zinc-200 transition hover:bg-white/5"
                >
                  <GraduationCap className="size-4 text-fuchsia-300" /> Ver el tutorial paso a paso
                </button>
              </div>
            </section>

            {/* LO QUE VAS A DESCUBRIR */}
            <section className="mt-20 sm:mt-28">
              <SectionTitle kicker="Tus 8 historias" title="Lo que vas a descubrir" />
              <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {CARDS.map((card) => (
                  <div key={card.id} className="relative overflow-hidden rounded-3xl p-5 text-white" style={{ backgroundImage: card.gradient }}>
                    <span className="absolute top-3 right-3 text-2xl">{card.stickers[0]}</span>
                    <p className="text-[11px] font-semibold tracking-widest uppercase" style={{ color: card.accent }}>
                      {String(card.index).padStart(2, "0")} · {card.kicker}
                    </p>
                    <p className="font-heading mt-6 text-lg leading-tight font-extrabold sm:text-xl">{card.title}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* GUÍA DE EXPORTACIÓN */}
            <section className="mx-auto mt-20 max-w-3xl sm:mt-28">
              <SectionTitle kicker="Ayuda" title="Exporta tu chat en 30 segundos" />
              <ExportGuide />
            </section>
          </>
        )}
      </main>

      <footer className="relative z-10 border-t border-white/5 px-5 py-10 text-center text-xs leading-relaxed text-zinc-500">
        <p className="font-heading mb-2 text-sm font-bold text-zinc-300">ChatRecap</p>
        ChatRecap es una herramienta independiente y no está afiliada a WhatsApp ni Meta. Tus chats se procesan localmente en tu dispositivo.
      </footer>

      {stats && !FREE_MODE && !isUnlocked && <UnlockBar onBuy={handleBuy} />}
      {showDemoModal && <DemoPaymentModal onClose={() => setShowDemoModal(false)} onSimulate={simulatePayment} />}
      {showTutorial && <Tutorial onClose={closeTutorial} onTrySample={stats ? undefined : () => loadSample("pareja")} />}
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="text-center">
      <p className="text-xs font-semibold tracking-[0.25em] text-fuchsia-300 uppercase">{kicker}</p>
      <h2 className="font-heading mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{title}</h2>
    </div>
  );
}

function ResultsView({
  stats,
  isUnlocked,
  onReset,
  onBuy,
}: {
  stats: ChatStats;
  isUnlocked: boolean;
  onReset: () => void;
  onBuy: () => void;
}) {
  const [mode, setMode] = useState<RecapMode>(() => defaultMode(stats));
  const names = stats.isGroup ? `Grupo de ${stats.participantCount}` : stats.participants.map((p) => p.name.split(/\s+/)[0]).join(" & ");
  const chips = [
    { icon: MessageSquare, label: `${stats.totalMessages.toLocaleString("es-MX")} mensajes` },
    { icon: CalendarDays, label: `${stats.daysElapsed.toLocaleString("es-MX")} días` },
    { icon: Users, label: `${stats.participantCount} participantes` },
  ];

  return (
    <section className="animate-float-in pt-8">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/10"
        >
          <ArrowLeft className="size-4" /> Analizar otro chat
        </button>
        <p className="text-xs font-semibold tracking-[0.25em] text-fuchsia-300 uppercase">Tu ChatRecap está listo</p>
        <h2 className="font-heading text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
          <span className="text-shimmer bg-gradient-to-r from-emerald-300 via-fuchsia-400 via-60% to-amber-300 bg-clip-text text-transparent">
            {names}
          </span>
        </h2>
        <div className="flex flex-wrap justify-center gap-2">
          {chips.map(({ icon: Icon, label }) => (
            <span key={label} className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5 text-sm text-zinc-300 ring-1 ring-white/10">
              <Icon className="size-3.5 text-zinc-400" /> {label}
            </span>
          ))}
        </div>
        {isUnlocked ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-4 py-1.5 text-sm font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
            <CheckCircle2 className="size-4" /> {FREE_MODE ? "Modo prueba gratis · todo desbloqueado" : "Desbloqueado · HD y sin marca de agua"}
          </span>
        ) : (
          <span className="inline-flex items-center gap-2 rounded-full bg-white/5 px-4 py-1.5 text-sm text-zinc-300 ring-1 ring-white/10">
            <Lock className="size-4 text-amber-300" /> 2 de 8 tarjetas gratis
          </span>
        )}
        <ModeSwitch mode={mode} onChange={setMode} />
        <p className="flex items-center gap-1.5 text-sm text-zinc-500">
          Desliza para ver tus 8 historias <ChevronRight className="swipe-hint size-4" />
        </p>
      </div>

      <div className="mt-6">
        <CardsCarousel stats={stats} mode={mode} isUnlocked={isUnlocked} onUnlockClick={onBuy} />
      </div>
    </section>
  );
}

function ModeSwitch({ mode, onChange }: { mode: RecapMode; onChange: (m: RecapMode) => void }) {
  const options = [
    { id: "pareja" as const, label: "Recap Pareja", hint: "Corazones que laten y textos para dos", icon: Heart, active: "from-rose-500 to-fuchsia-500" },
    { id: "grupo" as const, label: "Recap Grupo", hint: "Confeti, podio y arquetipos de grupo", icon: PartyPopper, active: "from-amber-400 to-orange-500" },
  ];
  const current = options.find((o) => o.id === mode)!;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="inline-flex rounded-full bg-zinc-900/80 p-1 ring-1 ring-white/10" role="radiogroup" aria-label="Estilo del recap">
        {options.map(({ id, label, icon: Icon, active }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={mode === id}
            onClick={() => onChange(id)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition ${
              mode === id ? `bg-gradient-to-r ${active} text-white shadow-lg` : "text-zinc-400 hover:text-white"
            }`}
          >
            <Icon className={`size-4 ${mode === id ? "animate-pulse" : ""}`} /> {label}
          </button>
        ))}
      </div>
      <p className="text-xs text-zinc-500">{current.hint}</p>
    </div>
  );
}

function UnlockBar({ onBuy }: { onBuy: () => void }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 p-3 sm:p-5">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-2.5 rounded-3xl border border-white/10 bg-zinc-900/90 p-3.5 shadow-2xl shadow-black/60 backdrop-blur-xl sm:flex-row sm:p-5">
        <div className="flex flex-1 items-center gap-3 text-left">
          <span className="hidden size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-amber-300 to-fuchsia-500 sm:grid">
            <Lock className="size-5 text-black" />
          </span>
          <p className="text-[13px] leading-snug text-zinc-200 sm:text-base">
            <b className="text-white">Desbloquea las 8 tarjetas en HD y sin marca de agua</b> — {PRICE_LABEL}{" "}
            <span className="text-zinc-400">(Pago único)</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onBuy}
          className="w-full shrink-0 rounded-full bg-gradient-to-r from-emerald-400 to-lime-300 px-6 py-2.5 font-bold sm:py-3 text-black shadow-[0_0_30px_-6px_rgba(74,222,128,0.7)] transition hover:brightness-110 sm:w-auto"
        >
          Desbloquear por {PRICE_LABEL}
        </button>
      </div>
    </div>
  );
}

function DemoPaymentModal({ onClose, onSimulate }: { onClose: () => void; onSimulate: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal="true">
      <div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-zinc-900 p-7 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="absolute top-4 right-4 rounded-full p-1.5 text-zinc-400 hover:bg-white/10">
          <X className="size-5" />
        </button>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300">
          Modo demostración
        </span>
        <h3 className="font-heading mt-4 text-2xl font-extrabold text-white">Pago de prueba</h3>
        <p className="mt-2 text-sm text-zinc-400">
          Aún no hay un enlace de pago configurado (<code className="text-zinc-300">NEXT_PUBLIC_PAYMENT_LINK</code>). Puedes simular una compra
          exitosa para probar el flujo completo.
        </p>
        <div className="mt-5 rounded-2xl bg-black/40 p-4 text-sm">
          <div className="flex justify-between text-zinc-300">
            <span>ChatRecap · 8 tarjetas HD</span>
            <span className="font-semibold text-white">{PRICE_LABEL}</span>
          </div>
          <p className="mt-1 text-xs text-zinc-500">Pago único · sin suscripción</p>
        </div>
        <button
          type="button"
          onClick={onSimulate}
          className="mt-6 w-full rounded-full bg-gradient-to-r from-emerald-400 to-lime-300 py-3 font-bold text-black transition hover:brightness-110"
        >
          Simular pago exitoso
        </button>
        <button type="button" onClick={onClose} className="mt-2 w-full rounded-full py-2.5 text-sm text-zinc-400 hover:text-white">
          Cancelar
        </button>
      </div>
    </div>
  );
}

function ExportGuide() {
  const [open, setOpen] = useState(true);
  const [tab, setTab] = useState<"android" | "ios">("android");
  const steps = {
    android: [
      "Abre el chat en WhatsApp y toca los tres puntos (⋮) arriba a la derecha.",
      "Selecciona Más → Exportar chat y elige «Sin archivos» (más rápido).",
      "Guarda el .txt (o el .zip) en tu dispositivo y súbelo aquí.",
    ],
    ios: [
      "Abre el chat y toca el nombre del contacto o grupo en la parte superior.",
      "Desliza hasta abajo y toca «Exportar chat» → «Sin archivos».",
      "Guarda el .zip en Archivos y súbelo aquí tal cual: lo descomprimimos por ti.",
    ],
  };

  return (
    <div className="mt-8 overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/50 text-left backdrop-blur">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-6 py-4 font-semibold text-white transition hover:bg-white/5"
      >
        ¿Cómo exporto mi chat?
        <ChevronDown className={`size-5 text-zinc-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <div className={`grid transition-all duration-300 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="overflow-hidden">
          <div className="border-t border-white/5 px-6 py-5">
            <div className="inline-flex rounded-full bg-black/40 p-1 ring-1 ring-white/10" role="tablist">
              {(
                [
                  ["android", "Android", Smartphone],
                  ["ios", "iPhone", Apple],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                    tab === id ? "bg-white text-black" : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <Icon className="size-4" /> {label}
                </button>
              ))}
            </div>
            <ol key={tab} className="animate-float-in mt-5 space-y-3">
              {steps[tab].map((s, i) => (
                <li key={s} className="flex gap-3 text-sm text-zinc-300">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  <span className="pt-1">{s}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
