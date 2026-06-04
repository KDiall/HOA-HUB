import { cookies } from "next/headers"
import crypto from "crypto"

const COOKIE_NAME = "admin_session"

function signToken(payload: Record<string, unknown>): string {
  const secret = process.env.AUTH_SECRET || "fallback-secret"
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url")
  const body = Buffer.from(JSON.stringify({ ...payload, iat: Date.now() })).toString("base64url")
  const signature = crypto.createHmac("sha256", secret).update(`${header}.${body}`).digest("base64url")
  return `${header}.${body}.${signature}`
}

function verifyToken(token: string): Record<string, unknown> | null {
  try {
    const secret = process.env.AUTH_SECRET || "fallback-secret"
    const parts = token.split(".")
    if (parts.length !== 3) return null
    const signature = crypto.createHmac("sha256", secret).update(`${parts[0]}.${parts[1]}`).digest("base64url")
    if (signature !== parts[2]) return null
    return JSON.parse(Buffer.from(parts[1], "base64url").toString())
  } catch {
    return null
  }
}

export function createSessionToken(email: string, role: string): string {
  return signToken({ email, role })
}

export function getSessionFromToken(token: string): { email: string; role: string } | null {
  const payload = verifyToken(token)
  if (!payload || !payload.email || !payload.role) return null
  return { email: payload.email as string, role: payload.role as string }
}

export async function setUserSession(email: string, role: string): Promise<void> {
  const store = await cookies()
  store.set(COOKIE_NAME, createSessionToken(email, role), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24,
  })
}

export async function getAdminSession(): Promise<{ email: string; role: string } | null> {
  const store = await cookies()
  const token = store.get(COOKIE_NAME)?.value
  if (!token) return null
  return getSessionFromToken(token)
}

export async function clearAdminSession(): Promise<void> {
  const store = await cookies()
  store.delete(COOKIE_NAME)
}
