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

## Despliegue en Vercel

- La rama **`main`** es la de producción: cada cambio en `main` actualiza la dirección pública (Vercel → *Settings → Environments → Production → Branch Tracking* debe decir `main`).
- Las demás ramas generan vistas previas, protegidas con inicio de sesión de Vercel (*Standard Protection*). Comparte siempre la dirección corta de producción (`*.vercel.app` sin `-git-` ni letras al azar), y usa esa misma en Stripe.

## Estructura

| Archivo | Qué hace |
| --- | --- |
| `src/app/page.tsx` | Landing, drag & drop, selector de periodo, pase ilimitado (compra, verificación y recuperación) |
| `src/app/api/pass/route.ts` | Verifica con Stripe que el pase se pagó (por sesión o por correo) |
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

**Música:** antes de grabar, el usuario elige *Sin música* o una de las canciones de `public/music/` (recortadas a 40 s), con botón para escucharlas. La canción se recorta a la duración del video con entrada y salida suaves y se codifica en AAC (Opus si el navegador no tiene AAC). Para agregar otra canción, súbela a `public/music/` y añádela a `MUSIC_TRACKS` en `src/lib/music.ts`.

## Periodo: todo el tiempo o sólo el año

Arriba del carrusel se elige **Todo el tiempo** o **Solo 2026** (el año del último mensaje del chat). El chat se analiza una vez por cada periodo al subirlo, así que cambiar es instantáneo. En modo anual las tarjetas muestran la etiqueta del año y «mensajes enviados en 2026». Si el chat entero ya es de ese año, o ese año tiene menos de 20 mensajes, el selector lo indica.

## Pase ilimitado ($40 MXN, pago único)

Un solo pago desbloquea **todos los recaps que el usuario quiera** en ese dispositivo (HD, sin marca de agua, PNG, ZIP y video). El pago se verifica en el servidor con Stripe (`src/app/api/pass/route.ts`); los chats nunca se envían, sólo el id de la sesión de pago o el correo.

1. En [Stripe](https://dashboard.stripe.com) crea un producto «ChatRecap · Pase ilimitado» de **$40 MXN, pago único**, y un **Payment Link** para él.
2. En el Payment Link → *Después del pago* → *No mostrar página de confirmación* → *Redirigir a tu sitio*, pon:

   ```
   https://TU-DOMINIO/?session_id={CHECKOUT_SESSION_ID}
   ```

   (Stripe reemplaza `{CHECKOUT_SESSION_ID}` automáticamente.)
3. En Vercel → *Settings → Environment Variables* añade:

   | Variable | Valor |
   | --- | --- |
   | `NEXT_PUBLIC_PAYMENT_LINK` | `https://buy.stripe.com/...` (tu Payment Link) |
   | `STRIPE_SECRET_KEY` | tu clave secreta `sk_live_...` (mejor una *restricted key* con permiso de **lectura** en Checkout Sessions) |
   | `STRIPE_PAYMENT_LINK_ID` | opcional: el id `plink_...` del enlace, para aceptar sólo ese producto |
   | `NEXT_PUBLIC_FREE_MODE` | `false` (para empezar a cobrar) |

4. Vuelve a desplegar.

Flujo: el usuario toca «Obtener pase por $40 MXN» → paga en Stripe → vuelve a `/?session_id=cs_...` → el servidor confirma con Stripe que está pagado → el pase se guarda en el navegador y todos los recaps quedan desbloqueados. Si cambia de celular o borra los datos del navegador, usa **«¿Ya pagaste?» → Recuperar mi compra** con el correo con el que pagó.

Sin `NEXT_PUBLIC_PAYMENT_LINK`, el botón abre un modal de demostración con **«Simular pago exitoso»** (activa un pase de prueba local).

> Nota: como todo se procesa en el navegador, el pase vive en el dispositivo; alguien con conocimientos técnicos podría activarlo a mano desde las herramientas de desarrollador. Para un producto de $40 es un equilibrio razonable entre simplicidad y protección: ya no basta con escribir `?unlocked=true` en la URL.
