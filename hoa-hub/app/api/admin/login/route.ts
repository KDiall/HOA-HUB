import { prisma } from "@/lib/prisma"
import { setUserSession } from "@/lib/admin-auth"
import { verifyPassword } from "@/lib/password"

export async function POST(req: Request) {
  const formData = await req.formData()
  const email = (formData.get("email") as string).toLowerCase().trim()
  const password = formData.get("password") as string

  const user = await prisma.user.findUnique({ where: { email } })

  if (!user || !user.passwordHash) {
    return Response.json({ error: "Invalid credentials" }, { status: 401 })
  }

  if (!user.isActive) {
    return Response.json({ error: "Account deactivated" }, { status: 401 })
  }

  const valid = await verifyPassword(password, user.passwordHash)
  if (!valid) {
    return Response.json({ error: "Invalid credentials" }, { status: 401 })
  }

  await setUserSession(user.email, user.role)

  return Response.json({ success: true })
}
