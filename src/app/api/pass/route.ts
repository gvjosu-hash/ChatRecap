/**
 * Verifica con Stripe que un "Pase ilimitado" se pagó de verdad.
 *
 * POST { sessionId }  → al volver del Payment Link (?session_id=cs_...)
 * POST { email }      → "Recuperar mi compra" en otro dispositivo o navegador
 *
 * Variables de entorno (sólo servidor, nunca NEXT_PUBLIC_):
 *   STRIPE_SECRET_KEY        sk_live_... / sk_test_... (o una restricted key con lectura de Checkout Sessions)
 *   STRIPE_PAYMENT_LINK_ID   opcional: plink_... para aceptar sólo pagos de ese enlace
 *
 * Los chats nunca llegan aquí: sólo el id de la sesión de pago o el correo.
 */

const STRIPE_API = "https://api.stripe.com/v1";
const SESSION_ID = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

type CheckoutSession = {
  id: string;
  status: string | null;
  payment_status: string;
  payment_link: string | null;
  customer_details?: { email?: string | null } | null;
};

function isValidPurchase(s: CheckoutSession) {
  const linkId = process.env.STRIPE_PAYMENT_LINK_ID;
  return s.status === "complete" && s.payment_status === "paid" && (!linkId || s.payment_link === linkId);
}

async function stripeGet<T>(path: string): Promise<T | null> {
  const res = await fetch(`${STRIPE_API}${path}`, {
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` },
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Stripe respondió ${res.status}`);
  return (await res.json()) as T;
}

export async function POST(request: Request) {
  if (!process.env.STRIPE_SECRET_KEY) {
    return Response.json({ ok: false, error: "not_configured" }, { status: 501 });
  }

  let body: { sessionId?: unknown; email?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  }

  try {
    if (typeof body.sessionId === "string") {
      if (!SESSION_ID.test(body.sessionId)) return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
      const session = await stripeGet<CheckoutSession>(`/checkout/sessions/${body.sessionId}`);
      if (!session || !isValidPurchase(session)) return Response.json({ ok: false, error: "not_paid" }, { status: 402 });
      return Response.json({ ok: true, ref: session.id });
    }

    if (typeof body.email === "string") {
      const email = body.email.trim().toLowerCase();
      if (!EMAIL.test(email)) return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
      const params = new URLSearchParams({ "customer_details[email]": email, status: "complete", limit: "20" });
      const linkId = process.env.STRIPE_PAYMENT_LINK_ID;
      if (linkId) params.set("payment_link", linkId);
      const list = await stripeGet<{ data: CheckoutSession[] }>(`/checkout/sessions?${params}`);
      const purchase = list?.data.find(isValidPurchase);
      if (!purchase) return Response.json({ ok: false, error: "not_found" }, { status: 404 });
      return Response.json({ ok: true, ref: purchase.id });
    }
  } catch {
    return Response.json({ ok: false, error: "provider_error" }, { status: 502 });
  }

  return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
}
