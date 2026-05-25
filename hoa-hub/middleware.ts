import { withAuth } from "@kinde-oss/kinde-auth-nextjs/middleware"

export default withAuth(
  async function middleware() {
    // Authenticated users pass through
  },
  {
    isReturnToCurrentPage: true,
    loginPage: "/api/auth/login",
  }
)

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/inventory/:path*",
    "/sales/:path*",
    "/expenses/:path*",
    "/schools/:path*",
    "/reports/:path*",
    "/team/:path*",
    "/settings/:path*",
  ],
}
