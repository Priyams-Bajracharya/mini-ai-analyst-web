'use client'
import { useState } from 'react'
import { useJobStream } from '@/lib/useJobStream'

// Live job view over SSE (replaces the old 2-second polling)
function JobStatus({ id }: { id: number }) {
  const { status, words, error } = useJobStream(id)
  const live = status !== 'done' && status !== 'error'

  return (
    <span>
      <span className="text-sm text-gray-500">[{status}]</span>{' '}
      {words.join(' ')}
      {live && <span className="animate-pulse">▍</span>}
      {error && <span className="text-red-600"> {error}</span>}
    </span>
  )
}

export default function JobsPage() {
  const [text, setText] = useState('')
  const [jobIds, setJobIds] = useState<number[]>([])
  const [error, setError] = useState('')


  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    if (!text.trim()) return

    const res = await fetch('/api/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    })

    if (!res.ok) {
      setError(`Failed (${res.status})`)
      return
    }
    const data = await res.json()
    setJobIds((prev) => [...prev, data.job_id])
    setText('')
  }

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold mb-4">Jobs</h1>
      <form onSubmit={handleSubmit} className="flex gap-2 max-w-md">
        <input
          className="border p-2 flex-1"
          placeholder="Ask the analyst..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className="border p-2">Ask</button>
      </form>
      {error && <p className="text-red-600">{error}</p>}
      <ul className="mt-4">
        {jobIds.map((id) => (
          <li key={id}>
            Job {id} created - <JobStatus id={id} />
          </li>
        ))}
      </ul>
    </main>
  )
}