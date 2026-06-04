import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const COOKIE_NAME = "admin_session"

export default function middleware(req: NextRequest) {
  if (req.cookies.has(COOKIE_NAME)) {
    return NextResponse.next()
  }

  const { pathname } = req.nextUrl
  const loginUrl = new URL("/login", req.url)
  loginUrl.searchParams.set("redirect", pathname)
  return NextResponse.redirect(loginUrl)
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/inventory/:path*",
    "/sales/:path*",
    "/expenses/:path*",
    "/users/:path*",
    "/reports/:path*",
    "/team/:path*",
    "/settings/:path*",
  ],
}
