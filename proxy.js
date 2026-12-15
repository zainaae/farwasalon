import { NextResponse } from 'next/server'
import { updateSession } from './lib/supabase/middleware.js'
import {
  MAINTENANCE_COOKIE,
  hasMaintenanceBypass,
  isMaintenanceEnabled,
  maintenanceHtml,
  maintenanceRetryAfterSeconds,
  maintenanceRobotsBody,
  wantsMaintenanceBypassCookie,
} from './lib/maintenance.js'

const BOT_AGENTS = /googlebot|bingbot|yandex|baiduspider|duckduckbot|slurp|msnbot|facebot|ia_archiver/i
const CANONICAL_HOST = 'farwasalon.com'

function maintenanceResponse(pathname) {
  const retryAfter = String(maintenanceRetryAfterSeconds())
  const headers = {
    'Retry-After': retryAfter,
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'X-Robots-Tag': 'noindex, nofollow',
  }

  if (pathname === '/robots.txt') {
    return new NextResponse(maintenanceRobotsBody(), {
      status: 503,
      headers: {
        ...headers,
        'Content-Type': 'text/plain; charset=utf-8',
      },
    })
  }

  if (pathname.endsWith('.xml') || pathname.includes('sitemap')) {
    return new NextResponse('Service Unavailable', {
      status: 503,
      headers: {
        ...headers,
        'Content-Type': 'text/plain; charset=utf-8',
      },
    })
  }

  return new NextResponse(maintenanceHtml(), {
    status: 503,
    headers: {
      ...headers,
      'Content-Type': 'text/html; charset=utf-8',
    },
  })
}

/**
 * Next.js 16 network boundary (formerly middleware).
 * Keeps www→apex + bot headers; gates /admin via Supabase staff session;
 * optional MAINTENANCE_MODE site-wide 503.
 */
export async function proxy(request) {
  const host = request.headers.get('host')?.split(':')[0]?.toLowerCase() ?? ''
  if (host === `www.${CANONICAL_HOST}`) {
    const url = request.nextUrl.clone()
    url.protocol = 'https:'
    url.host = CANONICAL_HOST
    return NextResponse.redirect(url, 308)
  }

  const pathname = request.nextUrl.pathname

  if (isMaintenanceEnabled() && !hasMaintenanceBypass(request)) {
    return maintenanceResponse(pathname)
  }

  let response
  if (pathname.startsWith('/admin')) {
    response = await updateSession(request)
  } else {
    const ua = request.headers.get('user-agent') || ''
    const isBot = BOT_AGENTS.test(ua)
    response = NextResponse.next()
    if (isBot) {
      response.headers.set('X-Robots-Tag', 'index, follow')
      response.headers.set('Cache-Control', 'public, max-age=3600, s-maxage=86400')
    }
  }

  if (wantsMaintenanceBypassCookie(request)) {
    const secret = process.env.MAINTENANCE_BYPASS_SECRET.trim()
    response.cookies.set(MAINTENANCE_COOKIE, secret, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 14,
    })
  }

  return response
}

export const config = {
  matcher: [
    // Skip hashed static + images. XML/sitemaps and robots.txt stay on the
    // proxy path so maintenance mode can 503 them too.
    '/((?!_next/static|_next/image|favicon\\.svg|favicon-32\\.png|logo\\.jpg|.*\\.(?:jpg|jpeg|png|gif|svg|mp4|webp|ico)).*)',
  ],
}
