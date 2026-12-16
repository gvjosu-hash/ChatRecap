"use client";

import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import {
  AlertCircle,
  Apple,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  FileArchive,
  Loader2,
  Lock,
  MessageCircleHeart,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import CardsCarousel from "@/components/CardsCarousel";
import { analyzeChatText, ChatParseError, readChatFile, type ChatStats } from "@/lib/whatsappParser";
import { generateSampleChat } from "@/lib/sampleChat";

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
    return parsed && parsed.version === 1 && Array.isArray(parsed.participants) ? parsed : null;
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

  const loadSample = async () => {
    setError(null);
    setLoading(true);
    await new Promise((r) => setTimeout(r, 350));
    try {
      finishAnalysis(generateSampleChat());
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
      {/* Brillos de fondo */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[600px] overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[480px] w-[780px] -translate-x-1/2 rounded-full bg-gradient-to-r from-emerald-500/20 via-fuchsia-500/15 to-cyan-500/20 blur-3xl" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-5">
        <button type="button" onClick={stats ? reset : undefined} className="flex items-center gap-2.5" aria-label="ChatRecap inicio">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 via-fuchsia-500 to-amber-400 shadow-lg shadow-fuchsia-500/20">
            <MessageCircleHeart className="size-5 text-white" strokeWidth={2.5} />
          </span>
          <span className="font-heading text-xl font-extrabold tracking-tight text-white">ChatRecap</span>
        </button>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-300 sm:text-xs">
          <ShieldCheck className="size-3.5" />
          100% Privado<span className="hidden sm:inline"> • Procesamiento Local</span>
        </span>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-5 pb-40">
        {!hydrated ? (
          <div className="grid min-h-[50vh] place-items-center">
            <Loader2 className="size-8 animate-spin text-zinc-600" />
          </div>
        ) : stats ? (
          <ResultsView stats={stats} isUnlocked={FREE_MODE || isUnlocked} onReset={reset} onBuy={handleBuy} />
        ) : (
          <section className="animate-float-in mx-auto max-w-2xl pt-8 text-center sm:pt-14">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-zinc-300 ring-1 ring-white/10">
              <Sparkles className="size-3.5 text-amber-300" /> Tu Wrapped de WhatsApp en 6 tarjetas
            </p>
            <h1 className="font-heading text-[2.6rem] leading-[1.02] font-extrabold tracking-tight text-white sm:text-6xl">
              Tu chat de WhatsApp,{" "}
              <span className="bg-gradient-to-r from-emerald-300 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">
                convertido en historia.
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-lg text-base text-zinc-400 sm:text-lg">
              Descubre quién escribe más, quién deja en visto, sus palabras favoritas y a qué hora nunca duermen. Todo se analiza en tu
              navegador: tu chat nunca sale de tu dispositivo.
            </p>

            {/* Drag & Drop */}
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
              className={`group mt-10 cursor-pointer rounded-3xl border-2 border-dashed p-8 transition sm:p-10 ${
                dragging
                  ? "border-emerald-400 bg-emerald-500/10"
                  : error
                    ? "border-rose-500/50 bg-rose-500/5"
                    : "border-zinc-700 bg-zinc-900/50 hover:border-zinc-500 hover:bg-zinc-900"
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
                <div className="flex flex-col items-center gap-3 py-4">
                  <Loader2 className="size-10 animate-spin text-emerald-400" />
                  <p className="font-semibold text-white">Analizando tu chat…</p>
                  <p className="text-sm text-zinc-500">Esto ocurre 100% en tu dispositivo</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <div className="grid size-16 place-items-center rounded-2xl bg-zinc-800 transition group-hover:scale-105 group-hover:bg-zinc-700">
                    <UploadCloud className="size-8 text-emerald-400" />
                  </div>
                  <p className="text-lg font-semibold text-white">
                    Arrastra tu chat aquí o <span className="text-emerald-400 underline underline-offset-4">elige un archivo</span>
                  </p>
                  <p className="flex items-center gap-1.5 text-sm text-zinc-500">
                    <FileArchive className="size-4" /> Archivos .txt o .zip exportados desde WhatsApp
                  </p>
                </div>
              )}
            </div>

            {error && (
              <div role="alert" className="mt-4 flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-left text-sm text-rose-200">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="mt-6 flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={loadSample}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-black shadow-lg shadow-white/10 transition hover:bg-zinc-200 disabled:opacity-50"
              >
                <Sparkles className="size-4" /> Probar con chat de ejemplo
              </button>
              <p className="text-xs text-zinc-500">Una conversación ficticia entre Sofía y Mateo · sin subir nada</p>
            </div>

            <ExportGuide />

            <div className="mt-12 grid gap-3 text-left sm:grid-cols-3">
              {[
                { icon: ShieldCheck, title: "Privado de verdad", text: "Sin servidores ni cuentas. Tu chat se lee en memoria y se queda en tu dispositivo." },
                { icon: Sparkles, title: "6 tarjetas épicas", text: "Estadísticas, récords y un diagnóstico de su dinámica, listas para historias." },
                { icon: Smartphone, title: "Listas para compartir", text: "PNG en 1080 × 1920 px, perfectas para Instagram, WhatsApp y TikTok." },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-2xl border border-white/5 bg-zinc-900/60 p-5">
                  <Icon className="size-5 text-emerald-400" />
                  <p className="mt-3 font-semibold text-white">{title}</p>
                  <p className="mt-1 text-sm text-zinc-400">{text}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="relative z-10 border-t border-white/5 px-5 py-8 text-center text-xs leading-relaxed text-zinc-500">
        ChatRecap es una herramienta independiente y no está afiliada a WhatsApp ni Meta. Tus chats se procesan localmente en tu dispositivo.
      </footer>

      {stats && !FREE_MODE && !isUnlocked && <UnlockBar onBuy={handleBuy} />}
      {showDemoModal && <DemoPaymentModal onClose={() => setShowDemoModal(false)} onSimulate={simulatePayment} />}
    </div>
  );
}

/* -------------------------------------------------------------------------- */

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
  const names = stats.isGroup
    ? `${stats.participantCount} participantes`
    : stats.participants.map((p) => p.name).join(" y ");

  return (
    <section className="animate-float-in pt-4">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/5"
        >
          <ArrowLeft className="size-4" /> Analizar otro chat
        </button>
        <h2 className="font-heading text-3xl font-extrabold tracking-tight text-white sm:text-5xl">Tu ChatRecap está listo</h2>
        <p className="text-zinc-400">
          {names} · {stats.totalMessages.toLocaleString("es-MX")} mensajes analizados en tu dispositivo
        </p>
        {isUnlocked ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-4 py-1.5 text-sm font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
            <CheckCircle2 className="size-4" /> {FREE_MODE ? "Modo prueba gratis · todo desbloqueado" : "Desbloqueado · HD y sin marca de agua"}
          </span>
        ) : (
          <span className="inline-flex items-center gap-2 rounded-full bg-white/5 px-4 py-1.5 text-sm text-zinc-300 ring-1 ring-white/10">
            <Lock className="size-4 text-amber-300" /> 2 de 6 tarjetas gratis · desliza para ver todas
          </span>
        )}
      </div>

      <div className="mt-8">
        <CardsCarousel stats={stats} isUnlocked={isUnlocked} onUnlockClick={onBuy} />
      </div>
    </section>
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
            <b className="text-white">Desbloquea las 6 tarjetas en HD y sin marca de agua</b> — {PRICE_LABEL}{" "}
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
            <span>ChatRecap · 6 tarjetas HD</span>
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
  const [open, setOpen] = useState(false);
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
    <div className="mt-10 overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/50 text-left">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-5 py-4 font-semibold text-white transition hover:bg-white/5"
      >
        ¿Cómo exporto mi chat?
        <ChevronDown className={`size-5 text-zinc-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <div className={`grid transition-all duration-300 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="overflow-hidden">
          <div className="grid gap-6 border-t border-white/5 px-5 py-5 sm:grid-cols-2">
            {(
              [
                ["Android", Smartphone, steps.android, "text-emerald-400"],
                ["iPhone (iOS)", Apple, steps.ios, "text-sky-400"],
              ] as const
            ).map(([label, Icon, list, color]) => (
              <div key={label}>
                <p className="flex items-center gap-2 font-semibold text-white">
                  <Icon className={`size-4 ${color}`} /> {label}
                </p>
                <ol className="mt-3 space-y-2.5">
                  {list.map((s, i) => (
                    <li key={s} className="flex gap-3 text-sm text-zinc-400">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/5 text-xs font-bold text-zinc-200">{i + 1}</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
