import {cookies} from "next/headers";

export async function GET(request:Request ,
    {params}:{params:Promise<{id:string}>}
){
    const {id} = await params
    const jar = await cookies()
    const token = jar.get('access')?.value
    if(!token) {
        return Response.json({error: 'Not logged in'}, {status: 401})
    }

    const res = await fetch(`${process.env.API_URL}/api/questions/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
    })

    const data= await res.json()
    return Response.json(data, {status: res.status})
}