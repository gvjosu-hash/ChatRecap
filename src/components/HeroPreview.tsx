"use client";

import { useMemo } from "react";
import StoryCard, { CARDS } from "@/components/StoryCard";
import { analyzeChatText } from "@/lib/whatsappParser";
import { generateSampleChat } from "@/lib/sampleChat";

/** Abanico de 3 tarjetas reales (con el chat de ejemplo) flotando en el hero. */
export default function HeroPreview() {
  const stats = useMemo(() => analyzeChatText(generateSampleChat()), []);
  const layout = [
    { card: CARDS[1], className: "-translate-x-[58%] -rotate-[11deg] scale-[0.86]", delay: "0s", z: "z-0" },
    { card: CARDS[CARDS.length - 1], className: "translate-x-[58%] rotate-[11deg] scale-[0.86]", delay: "-2s", z: "z-0" },
    { card: CARDS[0], className: "", delay: "-1s", z: "z-10" },
  ];

  return (
    <div aria-hidden className="relative mx-auto h-[340px] w-full max-w-[520px] sm:h-[500px] lg:h-[560px]">
      {/* halo */}
      <div className="absolute inset-x-10 top-1/2 h-2/3 -translate-y-1/2 rounded-full bg-gradient-to-tr from-emerald-500/30 via-fuchsia-500/25 to-amber-400/25 blur-3xl" />
      {layout.map(({ card, className, delay, z }) => (
        <div key={card.id} className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 ${z}`}>
          <div className={className}>
            <div className="hero-float w-[170px] sm:w-[240px] lg:w-[270px]" style={{ animationDelay: delay }}>
              <div className="rounded-[18px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/10">
                <StoryCard card={card} stats={stats} isUnlocked animate />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
