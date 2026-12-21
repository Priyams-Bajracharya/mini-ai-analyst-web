import { cookies } from 'next/headers'
import { refreshAccess } from '@/lib/auth'

const SSE_HEADERS = {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no', // stops nginx-style proxies from buffering
}

// Send failures as an SSE `error` event (status 200) so the page shows the message.
// On a non-200 response EventSource gives up with no reason the page can show.
function sseError(message: string) {
    return new Response(`event: error\ndata: ${message}\n\n`, { headers: SSE_HEADERS })
}

/**
 * Relays a Django SSE endpoint to the browser.
 * Adds the JWT from the httpOnly cookie (EventSource can't set headers),
 * refreshes it once on 401, and passes the stream through chunk by chunk.
 */
export async function relaySSE(request: Request, path: string): Promise<Response> {
    const jar = await cookies()
    const token = jar.get('access')?.value
    if (!token) return sseError('Not logged in')

    const callDjango = (accessToken: string) => {
        const headers: Record<string, string> = {
            Accept: 'text/event-stream',
            Authorization: `Bearer ${accessToken}`,
        }
        // On auto-reconnect the browser sends the last event id it saw. Pass it on so Django resumes there.
        const lastEventId = request.headers.get('Last-Event-ID')
        if (lastEventId) headers['Last-Event-ID'] = lastEventId

        return fetch(`${process.env.API_URL}${path}`, {
            headers,
            // Browser closes the EventSource -> request.signal aborts -> Django's generator stops.
            signal: request.signal,
            cache: 'no-store',
        })
    }

    let upstream: Response
    try {
        upstream = await callDjango(token)
        if (upstream.status === 401) {
            await upstream.body?.cancel()
            const newToken = await refreshAccess()
            if (!newToken) return sseError('Session expired, please log in again')
            upstream = await callDjango(newToken)
        }
    } catch {
        return sseError('Backend unreachable')
    }

    if (upstream.status === 404) return sseError('Job not found')
    if (!upstream.ok || !upstream.body) return sseError(`Upstream failed (${upstream.status})`)

    // upstream.body is a ReadableStream: handing it over unread keeps it streaming.
    return new Response(upstream.body, { headers: SSE_HEADERS })
}
