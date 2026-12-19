import {cookies} from "next/headers";

export async function GET(request: Request) {
    const jar = await cookies()
    const token = jar.get('access')?.value
    if(!token) {
        return Response.json({error:"Not logged in"}, {status: 401  })
    } else {
        return Response.json({message: "Logged in"}, {status: 200})
    }
}