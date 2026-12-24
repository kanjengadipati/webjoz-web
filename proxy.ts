import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { isReservedSubdomain } from '@/lib/subdomain'
import { isSiteRoutePath } from '@/lib/site-routes'

const DASHBOARD_HOST = 'app.webjoz.com'
const BASE_DOMAIN = 'webjoz.com'
const MARKETING_HOSTS = new Set([BASE_DOMAIN, `www.${BASE_DOMAIN}`, `stg.${BASE_DOMAIN}`])


export function proxy(request: NextRequest) {
  const host = request.headers.get('host') || ''

  // Surface the current path to server components (RootLayout) so it can
  // resolve the locale from the URL segment — App Router server components
  // have no direct pathname access.
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-webjoz-path', request.nextUrl.pathname)
  // RootLayout memakai header ini untuk TIDAK memasang tema platform (.dark) di situs hasil generate.
  if (isSiteRoutePath(request.nextUrl.pathname)) {
    requestHeaders.set('x-webjoz-site', '1')
  }
  const next = () => NextResponse.next({ request: { headers: requestHeaders } })

  // Explicit locale segment pins the locale so SSR + client render in that language.
  // Skip cookie writes on background prefetches so hovering/prefetching a link
  // doesn't overwrite the user's active locale cookie.
  const isPrefetch =
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('purpose') === 'prefetch'
  const { pathname } = request.nextUrl
  if (!isPrefetch && (pathname === '/en' || pathname.startsWith('/en/'))) {
    const res = next()
    res.cookies.set('webjoz_locale', 'en', { path: '/', maxAge: 60 * 60 * 24 * 365 })
    return res
  } else if (!isPrefetch && (pathname === '/id' || pathname.startsWith('/id/'))) {
    const res = next()
    res.cookies.set('webjoz_locale', 'id', { path: '/', maxAge: 60 * 60 * 24 * 365 })
    return res
  }

  // Pass dashboard or local development requests through normally, unless they are local subdomains
  const isVercelApp = host === 'webjoz.vercel.app' || host.endsWith('.vercel.app')
  if (
    host === DASHBOARD_HOST ||
    MARKETING_HOSTS.has(host) ||
    isVercelApp ||
    host === 'localhost:3000' ||
    host === '127.0.0.1:3000'
  ) {
    return next()
  }

  // Support local subdomain testing: redirect to path-based route /s/[subdomain]
  // e.g. cafe-jogja.localhost:3000 -> localhost:3000/s/cafe-jogja
  const localSubdomainMatch = host.match(/^([a-zA-Z0-9-]+)\.localhost(:\d+)?$/)
  if (localSubdomainMatch) {
    const subdomain = localSubdomainMatch[1]
    const port = localSubdomainMatch[2] || ''
    if (!isReservedSubdomain(subdomain)) {
      const pathUrl = new URL(request.url)
      pathUrl.hostname = 'localhost'
      pathUrl.port = port.replace(':', '') || '3000'
      pathUrl.pathname = `/s/${subdomain}${request.nextUrl.pathname === '/' ? '' : request.nextUrl.pathname}`
      return NextResponse.redirect(pathUrl)
    }
    return next()
  }

  // Production Subdomain check (e.g. cafe-jogja.webjoz.com)
  if (host.endsWith(`.${BASE_DOMAIN}`)) {
    const subdomain = host.replace(`.${BASE_DOMAIN}`, '')
    if (isReservedSubdomain(subdomain)) {
      return next()
    }
    requestHeaders.set('x-webjoz-site', '1')
    return NextResponse.rewrite(
      new URL(`/site/${subdomain}${request.nextUrl.pathname}`, request.url),
      { request: { headers: requestHeaders } }
    )
  }

  // Custom domain routing: rewrite to internal /site-by-domain/[host] path
  requestHeaders.set('x-webjoz-site', '1')
  return NextResponse.rewrite(
    new URL(`/site-by-domain/${host}${request.nextUrl.pathname}`, request.url),
    { request: { headers: requestHeaders } }
  )
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * 1. /api routes
     * 2. /_next (Next.js internals)
     * 3. /static / favicon.ico, images, etc.
     */
    '/((?!api|_next/static|_next/image|favicon.ico|logo.png|opengraph-image.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|css|js|ico|json)$).*)',
  ],
}
