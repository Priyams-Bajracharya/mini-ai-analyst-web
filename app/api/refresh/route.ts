import {cookies} from "next/headers";

export async function POST(){
    const jar = await cookies()
    const token = jar.get('refresh')?.value
    if(!token){
        return Response.json({
            error: 'Not logged in'
        },{status: 401})
    }

    const res = await fetch(`${process.env.API_URL}/api/token/refresh/`,{
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({refresh: token}),
    })

    if(!res.ok){
        return Response.json({
            error:'Failed toload new access token'},{status: 401
        })
    }
    const data = await res.json()
    jar.set('access',data.access, {httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',})

    return Response.json({
        ok:true },{ status: 200
    })
}