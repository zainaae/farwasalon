/**
 * Temporary site-wide maintenance gate (server/edge).
 * Toggle with MAINTENANCE_MODE=1 on Vercel. Optional owner preview via
 * MAINTENANCE_BYPASS_SECRET (?maint_bypass=… or cookie farwa_maint_bypass).
 */

export const MAINTENANCE_COOKIE = 'farwa_maint_bypass'
export const MAINTENANCE_QUERY = 'maint_bypass'

/** @param {string | undefined | null} value */
export function isMaintenanceEnabled(value = process.env.MAINTENANCE_MODE) {
  const v = String(value ?? '')
    .trim()
    .toLowerCase()
  return v === '1' || v === 'true' || v === 'yes' || v === 'on'
}

/** Seconds for Retry-After (default 3 days). */
export function maintenanceRetryAfterSeconds() {
  const raw = Number(process.env.MAINTENANCE_RETRY_AFTER || '259200')
  if (!Number.isFinite(raw) || raw < 60) return 259200
  return Math.floor(raw)
}

/** @param {import('next/server').NextRequest} request */
export function hasMaintenanceBypass(request) {
  const secret = process.env.MAINTENANCE_BYPASS_SECRET?.trim()
  if (!secret) return false
  const q = request.nextUrl.searchParams.get(MAINTENANCE_QUERY)
  if (q && q === secret) return true
  const cookie = request.cookies.get(MAINTENANCE_COOKIE)?.value
  return Boolean(cookie && cookie === secret)
}

/** @param {import('next/server').NextRequest} request */
export function wantsMaintenanceBypassCookie(request) {
  const secret = process.env.MAINTENANCE_BYPASS_SECRET?.trim()
  if (!secret) return false
  return request.nextUrl.searchParams.get(MAINTENANCE_QUERY) === secret
}

export function maintenanceRobotsBody() {
  return 'User-agent: *\nDisallow: /\n'
}

export function maintenanceHtml() {
  const wa =
    process.env.MAINTENANCE_WHATSAPP_URL?.trim() ||
    'https://wa.me/923222782254?text=Hi%21%20I%27d%20like%20to%20book%20an%20appointment%20at%20Farwa%20Beauty%20Salon.'
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Farwa Beauty Salon — temporarily closed online</title>
  <style>
    :root {
      --mist: #f8f5f1;
      --ink: #0d0d0d;
      --stone: #6b5f57;
      --plum: #6e2044;
      --berry: #9e2a52;
      --border: #e4ddd7;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 2rem 1.25rem;
      background:
        radial-gradient(ellipse 80% 50% at 50% -10%, rgba(158, 42, 82, 0.08), transparent 55%),
        var(--mist);
      color: var(--ink);
      font-family: Georgia, "Times New Roman", serif;
    }
    main {
      width: min(34rem, 100%);
      text-align: center;
    }
    .mark {
      font-size: 0.7rem;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      color: var(--plum);
      font-family: system-ui, sans-serif;
      font-weight: 600;
      margin: 0 0 1.25rem;
    }
    h1 {
      margin: 0 0 0.85rem;
      font-size: clamp(1.85rem, 5vw, 2.45rem);
      line-height: 1.12;
      letter-spacing: -0.02em;
      font-weight: 700;
    }
    p {
      margin: 0 auto 1.75rem;
      max-width: 28rem;
      color: var(--stone);
      font-family: system-ui, sans-serif;
      font-size: 1.02rem;
      line-height: 1.6;
    }
    a.cta {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      padding: 0.85rem 1.4rem;
      background: var(--ink);
      color: #fff;
      text-decoration: none;
      font-family: system-ui, sans-serif;
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      border-radius: 0.5rem;
    }
    a.cta:hover { background: var(--berry); }
    .note {
      margin-top: 1.5rem;
      font-family: system-ui, sans-serif;
      font-size: 0.82rem;
      color: var(--stone);
    }
  </style>
</head>
<body>
  <main>
    <p class="mark">Farwa Beauty Salon · PECHS</p>
    <h1>We&rsquo;ll be back in a few days</h1>
    <p>The website is temporarily offline for maintenance. WhatsApp us anytime to book or ask a question — the studio is still here for you.</p>
    <a class="cta" href="${wa}">WhatsApp to book</a>
    <p class="note">farwasalon.com · Karachi</p>
  </main>
</body>
</html>`
}
