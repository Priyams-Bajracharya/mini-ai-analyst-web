import { relaySSE } from '@/lib/sse'

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params
    return relaySSE(request, `/api/questions/${encodeURIComponent(id)}/stream/`)
}
