import { prisma } from "@/lib/prisma"
import { getAdminSession } from "@/lib/admin-auth"
import type { Role } from "@prisma/client"

export async function getCurrentUser() {
  const session = await getAdminSession()
  if (!session) return null

  const user = await prisma.user.findUnique({ where: { email: session.email } })
  if (!user) return null

  return user
}

export async function requireUser() {
  const user = await getCurrentUser()
  if (!user) throw new Error("UNAUTHENTICATED")
  if (!user.isActive) throw new Error("USER_DEACTIVATED")
  return user
}

export async function requireRole(allowed: Role[]) {
  const user = await requireUser()
  if (!allowed.includes(user.role)) throw new Error("FORBIDDEN")

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      image: user.image,
    },
  }
}
