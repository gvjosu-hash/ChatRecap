"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Clapperboard, Download, Film, Loader2, Lock, PackageOpen } from "lucide-react";
import StoryCard, { CARDS, resolveCard, type RecapMode } from "@/components/StoryCard";
import VideoExporter, { type VideoJob } from "@/components/VideoExporter";
import type { ChatStats } from "@/lib/whatsappParser";

const EXPORT_WIDTH = 1080;
const EXPORT_HEIGHT = 1920;

interface CardsCarouselProps {
  mode: RecapMode;
  stats: ChatStats;
  isUnlocked: boolean;
  onUnlockClick: () => void;
}

/** Renderiza un nodo de tarjeta a PNG de exactamente 1080x1920 sin recortes. */
async function renderCard(node: HTMLElement, fontEmbedCSS: string | undefined): Promise<Blob> {
  const { toCanvas } = await import("html-to-image");
  const rect = node.getBoundingClientRect();
  const width = node.offsetWidth || rect.width;
  const height = node.offsetHeight || rect.height;
  const options = {
    width,
    height,
    // El SVG intermedio es vectorial: escalarlo con pixelRatio produce texto nítido a 1080 px.
    pixelRatio: EXPORT_WIDTH / width,
    cacheBust: true,
    backgroundColor: "#09090b",
    fontEmbedCSS,
    style: { borderRadius: "0", transform: "none", margin: "0" },
  };
  // Safari a veces omite fuentes/emojis en el primer render: se hace un "calentamiento".
  if (/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) {
    await toCanvas(node, options).catch(() => null);
  }
  const rendered = await toCanvas(node, options);

  // Normaliza a 1080x1920 exactos (evita diferencias de ±1 px por redondeo).
  const canvas = document.createElement("canvas");
  canvas.width = EXPORT_WIDTH;
  canvas.height = EXPORT_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas no disponible");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(rendered, 0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No se pudo generar la imagen"))), "image/png")
  );
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default function CardsCarousel({ stats, isUnlocked, onUnlockClick, mode }: CardsCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const fontCSS = useRef<string | undefined>(undefined);
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [videoJob, setVideoJob] = useState<VideoJob | null>(null);

  const scrollTo = useCallback((index: number) => {
    const track = trackRef.current;
    const slide = track?.children[index] as HTMLElement | undefined;
    if (!track || !slide) return;
    track.scrollTo({ left: slide.offsetLeft - (track.clientWidth - slide.clientWidth) / 2, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => {
      const center = track.scrollLeft + track.clientWidth / 2;
      let best = 0;
      let bestDist = Infinity;
      Array.from(track.children).forEach((child, i) => {
        const el = child as HTMLElement;
        const dist = Math.abs(el.offsetLeft + el.clientWidth / 2 - center);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      });
      setActive(best);
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") scrollTo(Math.min(CARDS.length - 1, active + 1));
      if (e.key === "ArrowLeft") scrollTo(Math.max(0, active - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, scrollTo]);

  const getFontCSS = useCallback(async () => {
    if (fontCSS.current === undefined && cardRefs.current[0]) {
      const { getFontEmbedCSS } = await import("html-to-image");
      await document.fonts.ready;
      fontCSS.current = await getFontEmbedCSS(cardRefs.current[0]).catch(() => "");
    }
    return fontCSS.current || undefined;
  }, []);

  /** Congela las animaciones (estado final) mientras se capturan las tarjetas. */
  const withFrozenCards = async <T,>(fn: () => Promise<T>): Promise<T> => {
    setExporting(true);
    await new Promise((r) => setTimeout(r, 150));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    try {
      return await fn();
    } finally {
      setExporting(false);
    }
  };

  const downloadOne = async (i: number) => {
    const node = cardRefs.current[i];
    if (!node) return;
    setError(null);
    setBusy(CARDS[i].id);
    try {
      const fonts = await getFontCSS();
      const blob = await withFrozenCards(() => renderCard(cardRefs.current[i] ?? node, fonts));
      downloadBlob(blob, `ChatRecap-${CARDS[i].index}-${CARDS[i].id}.png`);
    } catch (e) {
      console.error(e);
      setError("No pudimos generar la imagen. Intenta de nuevo.");
    } finally {
      setBusy(null);
    }
  };

  const downloadAll = async () => {
    setError(null);
    setBusy("zip");
    try {
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      const fonts = await getFontCSS();
      await withFrozenCards(async () => {
        for (let i = 0; i < CARDS.length; i++) {
          const node = cardRefs.current[i];
          if (!node) continue;
          const blob = await renderCard(node, fonts);
          zip.file(`ChatRecap-${CARDS[i].index}-${CARDS[i].id}.png`, blob);
        }
      });
      const content = await zip.generateAsync({ type: "blob" });
      downloadBlob(content, "ChatRecap-Pack.zip");
    } catch (e) {
      console.error(e);
      setError("No pudimos generar el paquete .ZIP. Intenta de nuevo.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="w-full">
      <div className="relative">
        {/* Flechas (escritorio) */}
        <button
          type="button"
          aria-label="Tarjeta anterior"
          onClick={() => scrollTo(Math.max(0, active - 1))}
          disabled={active === 0}
          className="absolute top-1/2 left-2 z-10 hidden -translate-y-1/2 rounded-full border border-white/10 bg-zinc-900/80 p-3 text-white shadow-xl backdrop-blur transition hover:bg-zinc-800 disabled:opacity-30 md:block"
        >
          <ChevronLeft className="size-6" />
        </button>
        <button
          type="button"
          aria-label="Siguiente tarjeta"
          onClick={() => scrollTo(Math.min(CARDS.length - 1, active + 1))}
          disabled={active === CARDS.length - 1}
          className="absolute top-1/2 right-2 z-10 hidden -translate-y-1/2 rounded-full border border-white/10 bg-zinc-900/80 p-3 text-white shadow-xl backdrop-blur transition hover:bg-zinc-800 disabled:opacity-30 md:block"
        >
          <ChevronRight className="size-6" />
        </button>

        <div
          ref={trackRef}
          className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-[calc(50%-min(39vw,170px))] pt-2 pb-4 md:px-[calc(50%-170px)]"
        >
          {CARDS.map((card, i) => {
            const locked = card.locked && !isUnlocked;
            const title = resolveCard(card, stats, mode).title;
            return (
              <div
                key={card.id}
                className={`w-[min(78vw,340px)] shrink-0 snap-center transition duration-300 ${
                  i === active ? "scale-100 opacity-100" : "scale-[0.94] opacity-60"
                }`}
              >
                <StoryCard
                  mode={mode}
                  card={card}
                  stats={stats}
                  isUnlocked={isUnlocked}
                  animate={i === active && !exporting}
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                />
                <div className="mt-4 flex items-center justify-between gap-3 px-1">
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-500">Tarjeta {card.index} de {CARDS.length}</p>
                    <p className="line-clamp-2 text-sm leading-tight font-semibold text-white">{title}</p>
                  </div>
                  {isUnlocked ? (
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => downloadOne(i)}
                        disabled={busy !== null}
                        aria-label={`Descargar PNG de ${title}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-50"
                      >
                        {busy === card.id ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
                        PNG
                      </button>
                      <button
                        type="button"
                        onClick={() => setVideoJob({ cardIndexes: [i], filename: `ChatRecap-${card.index}-${card.id}` })}
                        disabled={busy !== null}
                        aria-label={`Descargar video de ${title}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-500 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-fuchsia-400 disabled:opacity-50"
                      >
                        <Film className="size-4" />
                        Video
                      </button>
                    </div>
                  ) : locked ? (
                    <button
                      type="button"
                      onClick={onUnlockClick}
                      className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-zinc-200 transition hover:bg-white/10"
                    >
                      <Lock className="size-4" /> Desbloquear
                    </button>
                  ) : (
                    <span className="shrink-0 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
                      Vista previa gratis
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Indicadores */}
      <div className="mt-2 flex justify-center gap-2">
        {CARDS.map((c, i) => (
          <button
            key={c.id}
            type="button"
            aria-label={`Ir a ${c.title}`}
            onClick={() => scrollTo(i)}
            className={`h-2 rounded-full transition-all ${i === active ? "w-8 bg-white" : "w-2 bg-zinc-700 hover:bg-zinc-500"}`}
          />
        ))}
      </div>

      {isUnlocked && (
        <div className="mt-8 flex flex-col items-center gap-3">
          <div className="flex flex-col items-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={downloadAll}
            disabled={busy !== null}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-400 to-lime-300 px-7 py-4 text-base font-bold text-black shadow-[0_0_40px_-8px_rgba(74,222,128,0.6)] transition hover:brightness-110 disabled:opacity-60"
          >
            {busy === "zip" ? <Loader2 className="size-5 animate-spin" /> : <PackageOpen className="size-5" />}
            {busy === "zip" ? "Generando 8 tarjetas en HD…" : "Descargar las 8 tarjetas (.ZIP)"}
          </button>
          <button
            type="button"
            onClick={() => setVideoJob({ cardIndexes: CARDS.map((_, i) => i), filename: "ChatRecap-Historias" })}
            disabled={busy !== null}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 px-7 py-4 text-base font-bold text-white shadow-[0_0_40px_-8px_rgba(217,70,239,0.6)] transition hover:brightness-110 disabled:opacity-60"
          >
            <Clapperboard className="size-5" />
            Video con las 8 historias (MP4)
          </button>
          </div>
          <p className="text-center text-xs text-zinc-500">PNG y video en 1080 × 1920 px, listos para Instagram, TikTok y estados de WhatsApp.</p>
        </div>
      )}
      {error && <p className="mt-4 text-center text-sm text-rose-400">{error}</p>}
      {videoJob && (
        <VideoExporter job={videoJob} mode={mode} stats={stats} isUnlocked={isUnlocked} getFontCSS={getFontCSS} onClose={() => setVideoJob(null)} />
      )}
    </section>
  );
}
