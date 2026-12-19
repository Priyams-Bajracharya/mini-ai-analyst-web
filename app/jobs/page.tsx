'use client'
import {useQuery} from '@tanstack/react-query'
import { useState } from 'react'

function JobStatus({ id }: { id: number }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['job', id],
    queryFn: async () => {
      const res = await fetch(`/api/questions/${id}`)
      if (!res.ok) throw new Error(`Failed (${res.status})`)
      return res.json()
    },
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === 'done' || status === 'error' ? false : 2000
},
  })

  if (isLoading) return <span> loading...</span>
  if (error) return <span> error: {error.message}</span>
  return <span> {data.status} ({data.progress}%)</span>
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