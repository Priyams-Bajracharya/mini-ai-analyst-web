'use client'
import { useEffect, useState } from 'react'

export type JobStream = {
  status: string // queued | running | retrying | reconnecting | done | error
  words: string[]
  error: string
}

/** Opens one SSE connection for a job and keeps its live state. */
export function useJobStream(id: number): JobStream {
  const [state, setState] = useState<JobStream>({ status: 'queued', words: [], error: '' })

  useEffect(() => {
    const es = new EventSource(`/api/questions/${id}/stream`)

    // Celery says running / retrying
    es.addEventListener('status', (e) => {
      const status = (e as MessageEvent).data
      setState((s) => ({ ...s, status }))
    })

    // each word of the answer (`event: message`)
    es.onmessage = (e) => {
      setState((s) => ({ ...s, words: [...s.words, e.data] }))
    }

    // a retry started over: throw away the partial answer
    es.addEventListener('reset', () => {
      setState((s) => ({ ...s, words: [] }))
    })

    es.addEventListener('done', () => {
      setState((s) => ({ ...s, status: 'done' }))
      es.close() // without this, EventSource would reconnect and start over
    })

    es.addEventListener('error', (e) => {
      if (e instanceof MessageEvent) {
        // Django or the relay sent `event: error`: the job failed for good
        setState((s) => ({ ...s, status: 'error', error: e.data }))
        es.close()
      } else if (es.readyState === EventSource.CLOSED) {
        setState((s) => ({ ...s, status: 'error', error: 'Connection lost' }))
      } else {
        // network blip: the browser retries by itself and sends Last-Event-ID
        setState((s) => ({ ...s, status: 'reconnecting' }))
      }
    })

    es.onopen = () => {
      setState((s) => (s.status === 'reconnecting' ? { ...s, status: 'running' } : s))
    }

    return () => es.close() // component unmounted / page left
  }, [id])

  return state
}
