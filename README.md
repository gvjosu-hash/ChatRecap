# ChatRecap

Tu chat de WhatsApp, convertido en historia. Sube un `.txt` o `.zip` exportado desde WhatsApp y obtén 8 tarjetas estilo *Wrapped* (1080 × 1920 px) listas para compartir. **Todo se procesa localmente en el navegador**: el chat nunca sale del dispositivo.

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS · `lucide-react` · `jszip` · `html-to-image`

## Desarrollo

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # build de producción
```

## Estructura

| Archivo | Qué hace |
| --- | --- |
| `src/app/page.tsx` | Landing, drag & drop, CTA de pago, modal demo y estado desbloqueado |
| `src/lib/whatsappParser.ts` | Parser iOS/Android (12 h y 24 h, multilínea), métricas y diagnóstico |
| `src/lib/sampleChat.ts` | Chat ficticio Sofía ↔ Mateo (~400 mensajes, determinista) |
| `src/components/CardsCarousel.tsx` | Carrusel, descarga PNG individual y pack `.ZIP` |
| `src/components/VideoExporter.tsx` | Exportación de video MP4 cuadro por cuadro |
| `src/components/StoryCard.tsx` | Diseño de las 8 tarjetas (unidades `cqw`, escalan a cualquier tamaño) |

## Modo prueba gratis

Por defecto la app está en **modo prueba**: las 8 tarjetas desbloqueadas, sin marca de agua ni barra de pago. Para activar el cobro, define en Vercel (o en `.env.local`):

```env
NEXT_PUBLIC_FREE_MODE=false
```

## Animaciones

Cada tarjeta se anima al llegar al centro del carrusel: entradas con rebote, números que cuentan, barras que crecen, emojis flotando y stickers. Al exportar, las animaciones se congelan para que los PNG salgan con el diseño final.

## Modos: Recap Pareja y Recap Grupo

Los resultados se muestran en uno de dos modos (se elige solo según el número de participantes y se puede cambiar con el selector):

- **Recap Pareja**: corazones que suben, corazón de fondo que late y "latido" en los datos protagonistas; títulos para dos ("¿Quién Busca a Quién?") y arquetipos de pareja (Cursis Oficiales, Cómplices de Madrugada, Podcast de Dos…).
- **Recap Grupo**: confeti, brincos de fiesta y podio del Top 3; arquetipos de grupo (Corporativo del Chisme, Radio Pasillo, La Dictadura del Admin, Grupo Fantasma…).

La tarjeta de horario se adapta a la hora pico: Horario Vampiro (0–4 h), Club de Madrugadores (5–8), Mañanitas de Mensajes (9–12), Sobremesa Chismosa (13–15), Tardecitas de Café (16–19), Prime Time Nocturno (20–21) y Búhos Nocturnos (22–23), cada una con sus colores y frase.

## Video (MP4)

Cada tarjeta puede descargarse como video animado (4 s) y también hay un video con las 8 historias seguidas (32 s), ambos en 1080 × 1920 a 24 fps. Se generan en el navegador: las animaciones se avanzan cuadro por cuadro (Web Animations API), cada cuadro se captura con `html-to-image` y se codifica en H.264 con WebCodecs vía [`mediabunny`](https://mediabunny.dev). Si el navegador no puede codificar H.264, se usa WebM (VP9/VP8). Requiere Chrome/Edge, Safari 16.4+ o Firefox 130+.

## Pagos (sin backend)

1. Copia `.env.example` a `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

2. Pega tu enlace de pago:

   ```env
   NEXT_PUBLIC_PAYMENT_LINK=https://buy.stripe.com/tu-enlace
   ```

3. En tu pasarela, configura la URL de éxito como `https://tu-dominio.com/?unlocked=true`.
4. Reinicia `npm run dev` (o vuelve a desplegar): las variables `NEXT_PUBLIC_*` se incrustan al compilar.

Sin la variable, el botón de compra abre un modal de demostración con **«Simular pago exitoso»**.

> ⚠️ Al no haber backend, el desbloqueo depende sólo del parámetro `?unlocked=true`, así que alguien con conocimientos técnicos podría escribirlo a mano. Es aceptable para un producto de bajo precio; si quieres validarlo, añade un endpoint que verifique la sesión de pago (p. ej. `session_id` de Stripe) antes de desbloquear.
