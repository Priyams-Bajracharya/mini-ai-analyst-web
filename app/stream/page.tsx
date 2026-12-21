'use client'
import { useEffect, useRef, useState } from 'react'

type Status = 'idle' | 'streaming' | 'done' | 'error'

export default function StreamPage() {
  const [words, setWords] = useState<string[]>([])
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')
  const sourceRef = useRef<EventSource | null>(null)

  function stop(next: Status) {
    sourceRef.current?.close()
    sourceRef.current = null
    setStatus(next)
  }

  function start() {
    sourceRef.current?.close()
    setWords([])
    setError('')
    setStatus('streaming')

    const es = new EventSource('/api/stream')
    sourceRef.current = es

    // `event: message` lines (and lines with no event name) land here.
    es.onmessage = (e) => {
      setWords((prev) => [...prev, e.data.trim()])
    }

    // Our custom `event: done` from Django.
    es.addEventListener('done', () => stop('done'))

    // 'error' fires for BOTH Django's `event: error` (a MessageEvent with data)
    // and the browser's own connection errors (a plain Event, no data).
    es.addEventListener('error', (e) => {
      setError(e instanceof MessageEvent ? e.data : 'Connection lost')
      // Close explicitly, otherwise EventSource keeps retrying forever.
      stop('error')
    })
  }

  // Close the connection if the user leaves the page mid-stream.
  useEffect(() => () => sourceRef.current?.close(), [])

  return (
    <main className="p-8 max-w-xl">
      <h1 className="text-2xl font-bold mb-4">Live stream (SSE)</h1>

      <div className="flex gap-2 mb-4">
        <button onClick={start} disabled={status === 'streaming'} className="border p-2 disabled:opacity-50">
          {status === 'streaming' ? 'Streaming…' : 'Start stream'}
        </button>
        {status === 'streaming' && (
          <button onClick={() => stop('idle')} className="border p-2">Stop</button>
        )}
      </div>

      <p className="min-h-8 text-lg">
        {words.join(' ')}
        {status === 'streaming' && <span className="animate-pulse">▍</span>}
      </p>

      <p className="text-sm text-gray-500 mt-2">status: {status}</p>
      {error && <p className="text-red-600">{error}</p>}
    </main>
  )
}
