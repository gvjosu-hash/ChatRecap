/** Canciones de fondo para los videos (recortadas a 40 s en /public/music). */
export const MUSIC_TRACKS = [
  { id: "snapshots", name: "Snapshots on the Floor", src: "/music/snapshots-on-the-floor.mp3" },
  { id: "stillness", name: "Stillness at the Shore", src: "/music/stillness-at-the-shore.mp3" },
] as const;

export type MusicId = "none" | (typeof MUSIC_TRACKS)[number]["id"];

export const MUSIC_KEY = "chatrecap_music";

export function loadMusicChoice(): MusicId {
  try {
    const saved = localStorage.getItem(MUSIC_KEY);
    if (saved === "none" || MUSIC_TRACKS.some((t) => t.id === saved)) return saved as MusicId;
  } catch {
    /* sin localStorage */
  }
  return MUSIC_TRACKS[0].id;
}

const SAMPLE_RATE = 44_100;
const FADE_IN = 0.4;

/**
 * Descarga y decodifica la canción, la recorta a `duration` segundos y le aplica
 * entrada y salida suaves. Devuelve un AudioBuffer listo para codificar.
 */
export async function renderMusic(src: string, duration: number): Promise<AudioBuffer> {
  const res = await fetch(src);
  if (!res.ok) throw new Error("No se pudo cargar la música");
  const data = await res.arrayBuffer();

  const ctx = new OfflineAudioContext(2, Math.ceil(duration * SAMPLE_RATE), SAMPLE_RATE);
  const decoded = await ctx.decodeAudioData(data);

  const source = ctx.createBufferSource();
  source.buffer = decoded;
  const gain = ctx.createGain();
  const fadeOut = Math.min(1.5, duration / 3);
  gain.gain.setValueAtTime(0, 0);
  gain.gain.linearRampToValueAtTime(1, FADE_IN);
  gain.gain.setValueAtTime(1, Math.max(FADE_IN, duration - fadeOut));
  gain.gain.linearRampToValueAtTime(0, duration);

  source.connect(gain).connect(ctx.destination);
  source.start(0);
  return ctx.startRendering();
}
