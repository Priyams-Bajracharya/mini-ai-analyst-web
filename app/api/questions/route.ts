import {cookies} from 'next/headers'
import {refreshAccess} from '@/lib/auth'

export async function POST(request:Request) {
    const {text} = await request.json()

    const jar = await cookies()
    const token = jar.get('access')?.value
    if(!token) {
        return Response.json({error: 'Not logged in'}, {status: 401})
    }

    let res = await fetch(`${process.env.API_URL}/api/questions/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({text}),
    })
        if (res.status === 401) {
        const newToken = await refreshAccess()
        if (newToken) {
            res = await fetch(`${process.env.API_URL}/api/questions/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${newToken}`
                },
                body: JSON.stringify({text}),
            })
        }
    }

    const data = await res.json()
    return Response.json(data, {status: res.status})
}
