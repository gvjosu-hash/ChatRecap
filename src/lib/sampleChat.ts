/**
 * Chat ficticio entre "Sofía" y "Mateo" (~400 mensajes) para la demo.
 * Se genera de forma determinista (semilla fija) en formato de exportación Android,
 * así la demo pasa exactamente por el mismo parser que un chat real.
 */

type Line = [who: "S" | "M", text: string];

const SCENES: Line[][] = [
  [["S", "buenos días ☀️"], ["M", "buenos días dormilona"], ["S", "dormilona tú, ayer te dormiste a media película 😂"], ["M", "era muy lenta la peli ok"], ["S", "jajaja era de acción Mateo"]],
  [["M", "ya viste el meme que te mandé?"], ["S", "<Multimedia omitido>"], ["S", "este es mejor 😂😂"], ["M", "JAJAJAJA no puede ser"], ["M", "literal somos nosotros"]],
  [["S", "<Multimedia omitido>"], ["M", "jajaja"], ["M", "tu gato me odia 😒"], ["S", "no te odia, solo te juzga"], ["M", "eso es peor"]],
  [["M", "qué quieres cenar?"], ["S", "tacos"], ["M", "otra vez tacos?"], ["S", "siempre tacos 🌮🌮🌮"], ["M", "ok tacos"], ["S", "te quiero ❤️"]],
  [["S", "audio omitido"], ["M", "jajaja te escuchas como ardilla"], ["S", "audio omitido"], ["M", "ok ok ya entendí, paso por ti a las 8"]],
  [["M", "audio omitido"], ["S", "no puedo escuchar audios ahorita, estoy en junta 😩"], ["M", "audio omitido"], ["S", "Mateo 😂"], ["M", "era importante jaja"]],
  [["S", "estoy viendo la serie sin ti"], ["M", "QUÉ"], ["M", "traición"], ["S", "jajaja mentira, te espero"], ["M", "más te vale 😤"]],
  [["M", "no puedo dormir"], ["S", "yo tampoco jaja"], ["M", "qué haces"], ["S", "viendo videos de perritos 🐶"], ["M", "mándame"], ["S", "<Multimedia omitido>"], ["M", "awww 🥹"], ["S", "ya duérmete"], ["M", "tú primero"]],
  [["S", "oye, mañana es el cumple de mi mamá"], ["M", "ya sé, ya compré el pastel 🎂"], ["S", "en serio??"], ["M", "obvio, soy el yerno favorito"], ["S", "eres el único yerno jajaja"]],
  [["M", "el tráfico está horrible"], ["S", "llegas tarde verdad"], ["M", "15 minutos máximo"], ["S", "o sea 40 😂"], ["M", "me conoces demasiado"]],
  [["S", "ya llegaste?"], ["M", "ya, todo bien"], ["S", "va 😘"]],
  [["M", "mira lo que encontré"], ["M", "<Multimedia omitido>"], ["S", "NOOO nuestra primera foto juntos 😭"], ["M", "qué jóvenes"], ["S", "fue hace dos años Mateo"], ["M", "por eso"]],
  [["S", "plan del sábado: playa 🏖️"], ["M", "me encanta el plan"], ["S", "llevo bloqueador, tú llevas snacks"], ["M", "trato"], ["S", "y no se te olvide la bocina"], ["M", "nunca"]],
  [["M", "jajajaja"], ["S", "qué"], ["M", "me acordé de cuando te caíste en el karaoke"], ["S", "NO HABLAMOS DE ESO"], ["M", "jajajajaja"], ["S", "🙄"]],
  [["S", "te extraño"], ["M", "yo más"], ["S", "no, yo más"], ["M", "ok tú más, pero yo muchísimo"], ["S", "tonto ❤️"]],
  [["M", "café?"], ["S", "siempre ☕"], ["M", "paso en 10"], ["S", "va"]],
  [["S", "audio omitido"], ["S", "audio omitido"], ["M", "jaja ok, sí te acompaño al súper"], ["S", "eres el mejor"]],
  [["M", "oye y si adoptamos un perrito?"], ["S", "MATEO"], ["S", "sí sí sí sí"], ["M", "jajaja era broma"], ["S", "ya no hay vuelta atrás 🐶"], ["M", "😅"]],
  [["S", "<Multimedia omitido>"], ["S", "qué opinas de este vestido para la boda?"], ["M", "te ves increíble"], ["S", "dices eso de todos"], ["M", "porque es verdad"]],
  [["M", "estoy aburrido en la oficina"], ["S", "jaja trabaja"], ["M", "mándame memes"], ["S", "<Multimedia omitido>"], ["S", "<Multimedia omitido>"], ["M", "jajajaja el segundo 😂"]],
  [["S", "ya viste el nuevo capítulo?"], ["M", "no me hagas spoiler"], ["S", "no digo nada, solo… 😱"], ["M", "SOFÍA"], ["S", "jajajaja"]],
  [["M", "buenas noches 🌙"], ["S", "buenas noches, sueña bonito"], ["M", "contigo siempre"], ["S", "cursi 😂❤️"]],
  [["S", "hoy fue un día horrible"], ["M", "qué pasó?"], ["S", "audio omitido"], ["M", "uff, lo siento mucho"], ["M", "paso por ti y vamos por helado?"], ["S", "sí por favor 🍦"]],
  [["M", "ya compré los boletos del concierto 🎸"], ["S", "NO TE CREO"], ["M", "<Multimedia omitido>"], ["S", "te amo te amo te amo"], ["M", "lo sé jaja"]],
  [["S", "hice pasta"], ["M", "me guardas?"], ["S", "ya me la comí toda"], ["M", "traición nivel 2"], ["S", "jajaja era broma, sí te guardé"]],
  [["M", "jaja"], ["S", "jajaja"], ["M", "jajajaja"], ["S", "ya, qué nos pasa 😂"]],
  [["S", "vamos al cine?"], ["M", "va, qué peli?"], ["S", "la de terror"], ["M", "no gracias"], ["S", "cobarde 😂"], ["M", "prudente"]],
  [["M", "mi mamá pregunta si vienen el domingo"], ["S", "claro, llevo postre"], ["M", "le va a encantar"], ["S", "pero el flan lo hago yo, no tú 😂"]],
  [["S", "Mateo"], ["S", "Mateo"], ["S", "MATEO"], ["M", "qué pasó?? 😨"], ["S", "nada, te extrañaba jaja"], ["M", "casi me da algo"]],
  [["M", "oye recuérdame comprar leche"], ["S", "ok"], ["S", "compra leche"], ["M", "jajaja gracias"]],
  [["S", "<Multimedia omitido>"], ["M", "qué bonito atardecer 🌅"], ["S", "lo tomé pensando en ti"], ["M", "🥹❤️"]],
  [["M", "ya estoy en la fila de los tacos"], ["S", "pídeme 3 de pastor"], ["M", "y una gringa?"], ["S", "me conoces tan bien"], ["M", "siempre"]],
  [["S", "no vas a creer lo que pasó en el trabajo", ], ["M", "cuéntame todo"], ["S", "audio omitido"], ["S", "audio omitido"], ["M", "NO PUEDE SER 😂"], ["S", "te lo juro"]],
  [["M", "¿Te acuerdas cuando dijimos que íbamos a hacer ejercicio?"], ["S", "no me acuerdo de nada"], ["M", "jaja yo tampoco"], ["S", "mañana empezamos"], ["M", "mañana empezamos"]],
  [["S", "lista del súper:\n- leche\n- huevos\n- tortillas\n- chocolate (obligatorio)"], ["M", "jaja el chocolate siempre obligatorio"], ["S", "es parte de la canasta básica"]],
  [["M", "<Multimedia omitido>"], ["S", "jajajaja quién es ese señor"], ["M", "yo en 40 años"], ["S", "igual te voy a querer 😂❤️"]],
  [["S", "ya me voy a dormir"], ["M", "nooo quédate un ratito"], ["S", "es la 1 am Mateo"], ["M", "5 minutos"], ["S", "eso dijiste hace una hora 😂"], ["M", "ok ok buenas noches 🌙"]],
  [["M", "feliz mesiversario ❤️"], ["S", "feliz mesiversario mi amor 🥰"], ["M", "te tengo una sorpresa"], ["S", "qué es??"], ["M", "sorpresa jaja"], ["S", "no me hagas esto 😩"]],
];

// Día récord: la noche del concierto
const CONCERT_NIGHT: Line[] = [
  ["S", "YA ESTAMOS AQUÍ 🎸🎸"], ["M", "no encuentro el estacionamiento"], ["S", "apúrate que ya va a empezar"], ["M", "voy corriendo"],
  ["S", "<Multimedia omitido>"], ["S", "<Multimedia omitido>"], ["M", "te veo, estás junto al puesto de playeras?"], ["S", "sí!!"],
  ["M", "audio omitido"], ["S", "no se escucha nada jajaja"], ["M", "olvídalo ya te vi 😂"], ["S", "<Multimedia omitido>"],
  ["M", "qué noche"], ["S", "la mejor noche"], ["M", "te quiero"], ["S", "yo más 🥹❤️"], ["M", "mañana no me levanto"], ["S", "yo tampoco jaja"],
];

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMES = { S: "Sofía", M: "Mateo" } as const;

function fmt(d: Date): string {
  const dd = d.getDate();
  const mm = d.getMonth() + 1;
  const yy = String(d.getFullYear()).slice(2);
  let h = d.getHours();
  const mer = h >= 12 ? "p. m." : "a. m.";
  h = h % 12 === 0 ? 12 : h % 12;
  const min = String(d.getMinutes()).padStart(2, "0");
  // Android 12h en español usa un espacio fino (\u202f) antes de "p. m." — el parser lo normaliza.
  return `${dd}/${mm}/${yy}, ${h}:${min}\u202f${mer}`;
}

export function generateSampleChat(): string {
  const rand = mulberry32(20260214);
  const start = new Date(2026, 1, 14, 9, 0, 0); // 14 feb 2026
  const out: string[] = [
    `${fmt(start)} - Los mensajes y las llamadas están cifrados de extremo a extremo. Nadie fuera de este chat, ni siquiera WhatsApp, puede leerlos ni escucharlos.`,
  ];
  let count = 0;
  let day = 0;
  let concertDone = false;
  const target = 400;
  // Horas típicas (con sesgo nocturno para un "horario vampiro" claro)
  const hours = [8, 9, 12, 13, 14, 17, 19, 20, 21, 22, 22, 23, 23, 23, 0, 1];

  while (count < target) {
    const date = new Date(start);
    date.setDate(start.getDate() + day);
    const scenesToday = 1 + Math.floor(rand() * 2);

    const isConcert = !concertDone && day >= 24;
    if (isConcert) concertDone = true;
    const todays: Line[][] = [];
    for (let i = 0; i < scenesToday; i++) todays.push(SCENES[Math.floor(rand() * SCENES.length)]);
    if (isConcert) todays.push(CONCERT_NIGHT);

    const usedHours = todays
      .map((_, i) => (isConcert && i === todays.length - 1 ? 21 : hours[Math.floor(rand() * hours.length)]))
      .sort((a, b) => (a < 5 ? a + 24 : a) - (b < 5 ? b + 24 : b));

    todays.forEach((scene, i) => {
      const t = new Date(date);
      const h = usedHours[i];
      if (h < 5) t.setDate(t.getDate() + 1);
      t.setHours(h, Math.floor(rand() * 50), 0, 0);
      for (const [who, text] of scene) {
        if (count >= target && !isConcert) return;
        out.push(`${fmt(t)} - ${NAMES[who]}: ${text}`);
        count++;
        // Sofía responde rápido; Mateo a veces se tarda (para el "Rey del Visto")
        const slowReply = who === "S" && rand() < 0.22;
        const gap = slowReply ? 30 + rand() * 200 : rand() * (who === "S" ? 4 : 2);
        t.setTime(t.getTime() + Math.max(0.3, gap) * 60_000);
      }
    });
    day += 1 + (rand() < 0.25 ? 1 : 0);
  }
  return out.join("\n");
}
