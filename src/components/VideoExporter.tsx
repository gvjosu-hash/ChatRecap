"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { Check, Film, Loader2, Music, Pause, Play, VolumeX, X } from "lucide-react";
import StoryCard, { CARDS, type RecapMode } from "@/components/StoryCard";
import type { ChatStats } from "@/lib/whatsappParser";
import { loadMusicChoice, MUSIC_KEY, MUSIC_TRACKS, renderMusic, type MusicId } from "@/lib/music";

/**
 * Exporta tarjetas animadas a video (MP4 H.264, o WebM como respaldo) 100% en el navegador.
 *
 * Cómo funciona: en lugar de grabar la pantalla en tiempo real (lo que daría saltos),
 * se pausan todas las animaciones CSS y se avanzan cuadro por cuadro con la Web Animations API.
 * Cada cuadro se captura con html-to-image y se codifica con WebCodecs vía mediabunny.
 * La música elegida se recorta a la duración del video, con entrada y salida suaves.
 */

const VIDEO_WIDTH = 1080;
const VIDEO_HEIGHT = 1920;
const FPS = 24;
const SECONDS_PER_CARD = 4;

export interface VideoJob {
  cardIndexes: number[];
  filename: string; // sin extensión
}

interface VideoExporterProps {
  job: VideoJob;
  mode: RecapMode;
  stats: ChatStats;
  isUnlocked: boolean;
  getFontCSS: () => Promise<string | undefined>;
  onClose: () => void;
}

type Phase = "choose" | "preparing" | "recording" | "done" | "error" | "unsupported";

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

export default function VideoExporter({ job, mode, stats, isUnlocked, getFontCSS, onClose }: VideoExporterProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const cancelled = useRef(false);
  const [cardPos, setCardPos] = useState(0);
  const [time, setTime] = useState(0);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<Phase>("choose");
  const [music, setMusic] = useState<MusicId>(loadMusicChoice);
  const [started, setStarted] = useState(false);
  const [noAudio, setNoAudio] = useState(false);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<{ url: string; name: string; size: number } | null>(null);

  useEffect(() => {
    if (!started) return;
    cancelled.current = false;
    let objectUrl: string | null = null;

    const run = async () => {
      if (typeof window.VideoEncoder === "undefined") {
        setPhase("unsupported");
        return;
      }
      const mb = await import("mediabunny");
      const { toCanvas } = await import("html-to-image");

      const codec = await mb.getFirstEncodableVideoCodec(["avc", "vp9", "vp8"], { width: VIDEO_WIDTH, height: VIDEO_HEIGHT });
      if (!codec) {
        setPhase("unsupported");
        return;
      }
      const isMp4 = codec === "avc";

      const canvas = document.createElement("canvas");
      canvas.width = VIDEO_WIDTH;
      canvas.height = VIDEO_HEIGHT;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas no disponible");

      const output = new mb.Output({
        format: isMp4 ? new mb.Mp4OutputFormat({ fastStart: "in-memory" }) : new mb.WebMOutputFormat(),
        target: new mb.BufferTarget(),
      });
      const source = new mb.CanvasSource(canvas, { codec, bitrate: mb.QUALITY_HIGH, keyFrameInterval: 1 });
      output.addVideoTrack(source, { frameRate: FPS });

      // Música de fondo (opcional): AAC en MP4, Opus como respaldo.
      const duration = SECONDS_PER_CARD * job.cardIndexes.length;
      const track = MUSIC_TRACKS.find((t) => t.id === music);
      let audio: { source: InstanceType<typeof mb.AudioBufferSource>; buffer: AudioBuffer } | null = null;
      if (track) {
        const audioCodec = await mb.getFirstEncodableAudioCodec(isMp4 ? ["aac", "opus"] : ["opus"], {
          numberOfChannels: 2,
          sampleRate: 44_100,
        });
        const buffer = audioCodec ? await renderMusic(track.src, duration).catch(() => null) : null;
        if (audioCodec && buffer) {
          const audioSource = new mb.AudioBufferSource({ codec: audioCodec, quality: mb.QUALITY_HIGH });
          output.addAudioTrack(audioSource);
          audio = { source: audioSource, buffer };
        } else {
          setNoAudio(true);
        }
      }

      await output.start();
      if (audio) {
        await audio.source.add(audio.buffer);
        audio.source.close();
      }

      const fontEmbedCSS = await getFontCSS();
      const framesPerCard = FPS * SECONDS_PER_CARD;
      const totalFrames = framesPerCard * job.cardIndexes.length;
      setPhase("recording");

      for (let k = 0; k < job.cardIndexes.length; k++) {
        flushSync(() => {
          setCardPos(k);
          setTime(0);
        });
        await nextFrame();
        await nextFrame();
        const node = cardRef.current;
        if (!node) throw new Error("Tarjeta no disponible");

        // Toma el control de todas las animaciones CSS de la tarjeta.
        const animations = node.getAnimations({ subtree: true });
        animations.forEach((a) => a.pause());

        const width = node.offsetWidth;
        const height = node.offsetHeight;

        for (let f = 0; f < framesPerCard; f++) {
          if (cancelled.current) {
            await output.cancel();
            return;
          }
          const t = f / FPS;
          flushSync(() => setTime(t));
          animations.forEach((a) => {
            a.currentTime = t * 1000;
          });

          const frame = await toCanvas(node, {
            width,
            height,
            pixelRatio: VIDEO_WIDTH / width,
            backgroundColor: "#09090b",
            fontEmbedCSS,
            style: { borderRadius: "0", transform: "none", margin: "0" },
          });
          ctx.drawImage(frame, 0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

          const index = k * framesPerCard + f;
          await source.add(index / FPS, 1 / FPS);
          setProgress((index + 1) / totalFrames);
        }
      }

      source.close();
      await output.finalize();
      const buffer = output.target.buffer;
      if (!buffer) throw new Error("Video vacío");
      const blob = new Blob([buffer], { type: isMp4 ? "video/mp4" : "video/webm" });
      objectUrl = URL.createObjectURL(blob);
      const name = `${job.filename}.${isMp4 ? "mp4" : "webm"}`;
      setResult({ url: objectUrl, name, size: blob.size });
      setPhase("done");

      // Descarga automática.
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
    };

    run().catch((e) => {
      console.error(e);
      if (cancelled.current) return;
      setMessage(e instanceof Error ? e.message : String(e));
      setPhase("error");
    });

    return () => {
      cancelled.current = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [job, getFontCSS, started, music]);

  // Vista previa de la canción en el selector.
  const previewRef = useRef<HTMLAudioElement | null>(null);
  const [previewing, setPreviewing] = useState<MusicId | null>(null);
  const stopPreview = () => {
    previewRef.current?.pause();
    previewRef.current = null;
    setPreviewing(null);
  };
  useEffect(() => () => previewRef.current?.pause(), []);
  const togglePreview = (id: MusicId, src: string) => {
    if (previewing === id) return stopPreview();
    stopPreview();
    const audio = new Audio(src);
    audio.onended = () => setPreviewing(null);
    void audio.play().catch(() => setPreviewing(null));
    previewRef.current = audio;
    setPreviewing(id);
  };

  const start = () => {
    stopPreview();
    try {
      localStorage.setItem(MUSIC_KEY, music);
    } catch {
      /* sin localStorage */
    }
    setPhase("preparing");
    setStarted(true);
  };

  const musicOptions = [
    { id: "none" as const, name: "Sin música", src: null },
    ...MUSIC_TRACKS.map((t) => ({ id: t.id, name: t.name, src: t.src as string | null })),
  ];

  const card = CARDS[job.cardIndexes[cardPos] ?? 0];
  const canShare = typeof navigator !== "undefined" && "canShare" in navigator;

  const share = async () => {
    if (!result) return;
    try {
      const blob = await fetch(result.url).then((r) => r.blob());
      const file = new File([blob], result.name, { type: blob.type });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "Mi ChatRecap" });
    } catch {
      /* el usuario canceló */
    }
  };

  // Portal al <body>: un ancestro con transform (animación de entrada) rompería el position: fixed.
  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="relative w-full max-w-sm rounded-3xl border border-white/10 bg-zinc-900 p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label={phase === "recording" || phase === "preparing" ? "Cancelar" : "Cerrar"}
          className="absolute top-4 right-4 rounded-full p-1.5 text-zinc-400 hover:bg-white/10"
        >
          <X className="size-5" />
        </button>

        <p className="flex items-center gap-2 font-semibold text-white">
          <Film className="size-5 text-fuchsia-400" />
          {phase === "choose"
            ? "Elige la música de tu video"
            : phase === "done"
              ? "¡Tu video está listo!"
              : job.cardIndexes.length > 1
                ? "Creando tu video de historias"
                : "Creando tu video"}
        </p>

        {phase === "choose" && (
          <div className="mt-5">
            <div className="flex flex-col gap-2" role="radiogroup" aria-label="Música del video">
              {musicOptions.map((opt) => {
                const selected = music === opt.id;
                return (
                  <div
                    key={opt.id}
                    className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
                      selected ? "border-fuchsia-400/70 bg-fuchsia-500/10" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                    }`}
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setMusic(opt.id)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className={`grid size-9 shrink-0 place-items-center rounded-xl ${
                          selected ? "bg-gradient-to-br from-fuchsia-500 to-violet-500 text-white" : "bg-white/10 text-zinc-400"
                        }`}
                      >
                        {opt.src ? <Music className="size-4" /> : <VolumeX className="size-4" />}
                      </span>
                      <span className="truncate text-sm font-semibold text-white">{opt.name}</span>
                      {selected && <Check className="ml-auto size-4 shrink-0 text-fuchsia-300" />}
                    </button>
                    {opt.src && (
                      <button
                        type="button"
                        onClick={() => togglePreview(opt.id, opt.src!)}
                        aria-label={previewing === opt.id ? `Pausar ${opt.name}` : `Escuchar ${opt.name}`}
                        className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-black transition hover:bg-zinc-200"
                      >
                        {previewing === opt.id ? <Pause className="size-4" /> : <Play className="size-4 translate-x-px" />}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={start}
              className="mt-5 w-full rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 py-3 font-bold text-white shadow-lg shadow-fuchsia-500/25 transition hover:brightness-110"
            >
              Crear video
            </button>
          </div>
        )}

        {/* Vista previa de la tarjeta que se está grabando */}
        <div className={`mx-auto mt-5 w-[min(62vw,230px)] ${phase === "choose" ? "hidden" : ""}`}>
          {phase === "done" && result ? (
            <video src={result.url} className="aspect-[9/16] w-full rounded-2xl bg-black" autoPlay loop playsInline controls />
          ) : (
            <StoryCard key={card.id} card={card} mode={mode} stats={stats} isUnlocked={isUnlocked} animate time={time} ref={cardRef} />
          )}
        </div>

        {(phase === "preparing" || phase === "recording") && (
          <div className="mt-5">
            <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 via-violet-400 to-cyan-300 transition-[width] duration-150"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <p className="mt-2 flex items-center justify-center gap-2 text-sm text-zinc-400">
              <Loader2 className="size-4 animate-spin" />
              {phase === "preparing"
                ? "Preparando…"
                : `Grabando ${job.cardIndexes.length > 1 ? `historia ${cardPos + 1} de ${job.cardIndexes.length} · ` : ""}${Math.round(progress * 100)}%`}
            </p>
            <p className="mt-1 text-center text-xs text-zinc-500">Se procesa en tu dispositivo. No cierres esta pestaña.</p>
          </div>
        )}

        {phase === "done" && noAudio && (
          <p className="mt-4 rounded-2xl bg-amber-500/10 p-3 text-center text-xs text-amber-200">
            Tu navegador no pudo agregar la música, así que el video quedó sin sonido.
          </p>
        )}
        {phase === "done" && result && (
          <div className="mt-5 flex flex-col gap-2">
            <a
              href={result.url}
              download={result.name}
              className="rounded-full bg-white py-3 text-center font-semibold text-black transition hover:bg-zinc-200"
            >
              Descargar de nuevo ({(result.size / 1024 / 1024).toFixed(1)} MB)
            </a>
            {canShare && (
              <button
                type="button"
                onClick={share}
                className="rounded-full border border-white/15 py-3 font-semibold text-white transition hover:bg-white/10"
              >
                Compartir
              </button>
            )}
          </div>
        )}

        {phase === "unsupported" && (
          <p className="mt-5 rounded-2xl bg-amber-500/10 p-4 text-sm text-amber-200">
            Tu navegador no permite crear videos. Prueba con Chrome, Edge o Safari actualizado.
          </p>
        )}
        {phase === "error" && (
          <p className="mt-5 rounded-2xl bg-rose-500/10 p-4 text-sm text-rose-200">No pudimos crear el video. Intenta de nuevo. ({message})</p>
        )}
      </div>
    </div>
  ,
    document.body
  );
}
