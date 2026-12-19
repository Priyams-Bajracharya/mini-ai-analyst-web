import { cookies } from "next/headers";

export async function refreshAccess(): Promise<string | null> {
  const jar = await cookies();
  const refresh = jar.get("refresh")?.value;
  if (!refresh) return null;

  const res = await fetch(`${process.env.API_URL}/api/token/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  });
  if (!res.ok) return null;

  const data = await res.json();
  jar.set("access", data.access, {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
});
  return data.access;
}