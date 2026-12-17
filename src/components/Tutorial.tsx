"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  EllipsisVertical,
  FileText,
  Film,
  Hand,
  ImageIcon,
  Lock,
  PackageOpen,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";

export const TUTORIAL_KEY = "chatrecap_tutorial_seen";

interface Step {
  badge: string;
  title: string;
  text: ReactNode;
  art: ReactNode;
}

/* ------------------------------ Ilustraciones ----------------------------- */

function ArtExport() {
  return (
    <div className="relative mx-auto h-full w-[170px] rounded-[26px] border-4 border-zinc-800 bg-zinc-950 p-2 shadow-2xl">
      <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-zinc-800" />
      <div className="flex items-center gap-2 rounded-xl bg-zinc-900 px-2 py-1.5">
        <span className="size-5 rounded-full bg-gradient-to-br from-fuchsia-400 to-amber-300" />
        <span className="h-2 w-14 rounded-full bg-zinc-700" />
        <EllipsisVertical className="ml-auto size-4 text-zinc-400" />
      </div>
      <div className="mt-2 space-y-1.5 px-1">
        <div className="h-4 w-20 rounded-lg rounded-bl-sm bg-zinc-800" />
        <div className="ml-auto h-4 w-16 rounded-lg rounded-br-sm bg-emerald-700/70" />
        <div className="h-4 w-24 rounded-lg rounded-bl-sm bg-zinc-800" />
      </div>
      {/* Menú */}
      <div className="tut-menu absolute top-10 right-3 w-[118px] rounded-xl border border-white/10 bg-zinc-800 p-1 text-[10px] text-zinc-300 shadow-xl">
        <p className="rounded-md px-2 py-1">Buscar</p>
        <p className="rounded-md px-2 py-1">Silenciar</p>
        <p className="tut-highlight rounded-md px-2 py-1 font-semibold text-white">Exportar chat</p>
        <p className="rounded-md px-2 py-1 text-[9px] text-emerald-300">→ Sin archivos</p>
      </div>
    </div>
  );
}

function ArtUpload() {
  return (
    <div className="relative mx-auto flex h-full w-full max-w-[260px] flex-col items-center justify-end">
      <div className="tut-drop absolute top-1 flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-zinc-900 shadow-xl">
        <FileText className="size-4 text-emerald-600" /> _chat.txt
      </div>
      <div className="tut-zone flex h-[100px] w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-emerald-400/60 bg-emerald-400/10">
        <UploadCloud className="size-7 text-emerald-300" />
        <span className="text-[11px] font-medium text-emerald-200">Suelta aquí</span>
      </div>
      <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-black/30 px-2.5 py-1 text-[10px] font-semibold text-white">
        <Lock className="size-3" /> Se queda en tu dispositivo
      </span>
    </div>
  );
}

function ArtSwipe() {
  const cards = [
    "linear-gradient(160deg,#022c22,#047857 50%,#a3e635)",
    "linear-gradient(165deg,#3b0764,#c026d3 60%,#f472b6)",
    "linear-gradient(170deg,#0b1354,#2563eb 55%,#22d3ee)",
  ];
  return (
    <div className="relative mx-auto flex h-full w-full items-center justify-center">
      <div className="tut-swipe-track flex gap-3">
        {cards.map((bg, i) => (
          <div key={i} className="flex h-[150px] w-[86px] shrink-0 flex-col justify-between rounded-2xl p-2.5 shadow-xl" style={{ backgroundImage: bg }}>
            <span className="h-1.5 w-8 rounded-full bg-white/70" />
            <span className="text-2xl font-black text-white">{["400", "51%", "👀"][i]}</span>
            <span className="h-1.5 w-12 rounded-full bg-white/40" />
          </div>
        ))}
      </div>
      <Hand className="tut-hand absolute bottom-0 left-1/2 size-9 text-white drop-shadow-lg" />
    </div>
  );
}

function ArtShare() {
  return (
    <div className="relative mx-auto flex h-full w-full max-w-[250px] flex-col items-center justify-center gap-2.5">
      {[
        { icon: ImageIcon, label: "PNG en HD", cls: "bg-white text-black" },
        { icon: Film, label: "Video animado", cls: "bg-fuchsia-500 text-white" },
        { icon: PackageOpen, label: "Pack de 8 (.ZIP)", cls: "bg-emerald-400 text-black" },
      ].map(({ icon: Icon, label, cls }, i) => (
        <div key={label} className={`tut-pop flex w-full items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold shadow-lg ${cls}`} style={{ animationDelay: `${i * 0.18}s` }}>
          <Icon className="size-4" /> {label}
          <Download className="tut-bob ml-auto size-4" style={{ animationDelay: `${0.6 + i * 0.2}s` }} />
        </div>
      ))}
    </div>
  );
}

const STEPS: Step[] = [
  {
    badge: "Paso 1",
    title: "Exporta tu chat",
    text: (
      <>
        En WhatsApp abre el chat → <b>⋮ / nombre del chat</b> → <b>Exportar chat</b> → <b>Sin archivos</b>. Guárdalo en tu teléfono o
        computadora.
      </>
    ),
    art: <ArtExport />,
  },
  {
    badge: "Paso 2",
    title: "Súbelo aquí",
    text: (
      <>
        Arrastra o elige el <b>.txt</b> (Android) o el <b>.zip</b> (iPhone). Lo analizamos en segundos <b>dentro de tu navegador</b>: nada se sube
        a internet.
      </>
    ),
    art: <ArtUpload />,
  },
  {
    badge: "Paso 3",
    title: "Desliza tus 8 historias",
    text: (
      <>
        Usa las flechas o desliza con el dedo para ver tu resumen, quién escribe más, el rey del visto, quién empieza, sus palabras, su horario, su
        semana y su diagnóstico.
      </>
    ),
    art: <ArtSwipe />,
  },
  {
    badge: "Paso 4",
    title: "Descarga y comparte",
    text: (
      <>
        Baja cada historia en <b>PNG</b> o en <b>video animado</b>, o todo junto. Listo para Instagram, TikTok y estados de WhatsApp.
      </>
    ),
    art: <ArtShare />,
  },
];

const ART_BG = [
  "from-emerald-500/30 to-teal-500/10",
  "from-cyan-500/30 to-blue-500/10",
  "from-fuchsia-500/30 to-violet-500/10",
  "from-amber-400/30 to-orange-500/10",
];

/* --------------------------------- Modal --------------------------------- */

export default function Tutorial({ onClose, onTrySample }: { onClose: () => void; onTrySample?: () => void }) {
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;
  const current = STEPS[step];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setStep((s) => Math.min(STEPS.length - 1, s + 1));
      if (e.key === "ArrowLeft") setStep((s) => Math.max(0, s - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-md" onClick={onClose} role="dialog" aria-modal="true" aria-label="Tutorial">
      <div
        className="animate-float-in relative w-full max-w-md overflow-hidden rounded-[28px] border border-white/10 bg-zinc-950 shadow-[0_40px_120px_-30px_rgba(217,70,239,0.45)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" onClick={onClose} aria-label="Cerrar tutorial" className="absolute top-4 right-4 z-10 rounded-full bg-black/30 p-1.5 text-zinc-300 hover:bg-white/10">
          <X className="size-5" />
        </button>

        {/* Ilustración */}
        <div key={step} className={`tut-scene relative h-[240px] bg-gradient-to-br px-6 pt-8 pb-6 ${ART_BG[step]}`}>
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:16px_16px]" />
          <div className="relative h-full">{current.art}</div>
        </div>

        {/* Texto */}
        <div className="px-6 pt-5 pb-6">
          <div className="flex gap-1.5">
            {STEPS.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Ir al paso ${i + 1}`}
                onClick={() => setStep(i)}
                className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? "bg-white" : "bg-zinc-800"}`}
              />
            ))}
          </div>
          <p className="mt-4 text-xs font-semibold tracking-widest text-fuchsia-300 uppercase">{current.badge} de 4</p>
          <h3 key={`t${step}`} className="font-heading tut-text mt-1 text-2xl font-extrabold text-white">
            {current.title}
          </h3>
          <p key={`p${step}`} className="tut-text mt-2 min-h-[72px] text-[15px] leading-relaxed text-zinc-400 [&_b]:text-zinc-200">
            {current.text}
          </p>

          <div className="mt-5 flex items-center gap-2">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-zinc-300 hover:bg-white/5"
              >
                <ArrowLeft className="size-4" /> Atrás
              </button>
            ) : (
              <button type="button" onClick={onClose} className="rounded-full px-4 py-2.5 text-sm font-medium text-zinc-500 hover:text-zinc-300">
                Saltar
              </button>
            )}
            {last ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTrySample?.();
                }}
                className="ml-auto inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-amber-400 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-fuchsia-500/30 transition hover:brightness-110"
              >
                <Sparkles className="size-4" /> {onTrySample ? "Probar con el ejemplo" : "¡Listo!"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-black transition hover:bg-zinc-200"
              >
                Siguiente <ArrowRight className="size-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
