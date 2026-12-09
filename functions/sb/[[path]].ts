// Reverse-proxies /sb/* on uniklife-ops.pages.dev to the Supabase project,
// so every Supabase call (REST, Auth, Realtime, Storage) is same-origin from
// the browser's point of view. Embedded browsers (VS Code's Simple Browser)
// sandbox pages and block direct cross-origin fetches to *.supabase.co,
// surfacing as "Failed to fetch" — this removes that cross-origin hop
// entirely, in both dev (see vite.config.ts) and production.
//
// The Supabase project URL is not a secret: it's already public in the
// client bundle and every table is protected by RLS. Falling back to a
// hardcoded constant avoids depending on Pages dashboard env config.
const DEFAULT_SUPABASE_URL = 'https://fxumhhohddbauwnsxelo.supabase.co'

interface Env {
  VITE_SUPABASE_URL?: string
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const supabaseUrl = context.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL
  const incoming = new URL(context.request.url)
  const upstreamPath = incoming.pathname.replace(/^\/sb/, '')
  const upstream = new URL(upstreamPath + incoming.search, supabaseUrl)

  const headers = new Headers(context.request.headers)
  headers.delete('host')
  headers.delete('cf-connecting-ip')
  headers.delete('cf-ipcountry')
  headers.delete('cf-ray')
  headers.delete('cf-visitor')

  // Realtime connects over WebSocket; forwarding the original request lets
  // the Workers runtime negotiate the upgrade with the upstream directly.
  if (context.request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
    return fetch(upstream.toString(), {
      method: context.request.method,
      headers,
      // @ts-expect-error - Workers-specific websocket passthrough
      body: context.request.body,
    })
  }

  const init: RequestInit = {
    method: context.request.method,
    headers,
    redirect: 'manual',
  }
  if (!['GET', 'HEAD'].includes(context.request.method)) {
    init.body = context.request.body
    // @ts-expect-error - required by the Workers runtime for streaming request bodies
    init.duplex = 'half'
  }

  const response = await fetch(upstream.toString(), init)

  const responseHeaders = new Headers(response.headers)
  responseHeaders.delete('content-encoding')
  responseHeaders.delete('content-length')

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  })
}
