import { cookies } from 'next/headers'

export async function POST(request: Request) {
  const { username, password } = await request.json()

  const res = await fetch(`${process.env.API_URL}/api/token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })

  if (!res.ok) {
    return Response.json({ error: 'Bad login' }, { status: 401 })
  }

  const { access, refresh } = await res.json()
  const jar = await cookies()
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  }
  jar.set('access', access, options)
  jar.set('refresh', refresh, options)

  return Response.json({ ok: true })
}