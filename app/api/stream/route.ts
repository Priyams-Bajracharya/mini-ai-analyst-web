import { relaySSE } from '@/lib/sse'

// Demo stream (Django's stream_demo), used by the /stream page.
export async function GET(request: Request) {
    return relaySSE(request, '/api/questions/stream/')
}
