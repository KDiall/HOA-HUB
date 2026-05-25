import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server"
import { prisma } from "@/lib/prisma"
import type { Role } from "@prisma/client"

/**
 * Get the current Kinde-authenticated user, syncing them with our database.
 * Creates a new User row if one doesn't exist.
 * Auto-assigns SUPER_ADMIN if email matches SUPER_ADMIN_EMAIL env var.
 * Returns null if not authenticated.
 */
export async function getCurrentUser() {
  const { getUser, isAuthenticated } = getKindeServerSession()
  
  const authed = await isAuthenticated()
  if (!authed) return null
  
  const kindeUser = await getUser()
  if (!kindeUser?.email) return null
  
  // Sync Kinde user to our DB
  const isSuperAdmin = process.env.SUPER_ADMIN_EMAIL === kindeUser.email
  const fullName = [kindeUser.given_name, kindeUser.family_name]
    .filter(Boolean)
    .join(" ") || null
  
  const user = await prisma.user.upsert({
    where: { email: kindeUser.email },
    update: {
      kindeId: kindeUser.id,
      name: fullName,
      image: kindeUser.picture || null,
    },
    create: {
      email: kindeUser.email,
      kindeId: kindeUser.id,
      name: fullName,
      image: kindeUser.picture || null,
      role: isSuperAdmin ? "SUPER_ADMIN" : "SALES_OFFICER",
      isActive: true,
    },
  })
  
  return user
}

/**
 * Require an authenticated user. Throws if not authenticated.
 */
export async function requireUser() {
  const user = await getCurrentUser()
  if (!user) throw new Error("UNAUTHENTICATED")
  if (!user.isActive) throw new Error("USER_DEACTIVATED")
  return user
}

/**
 * Require an authenticated user with one of the allowed roles.
 */
export async function requireRole(allowed: Role[]) {
  const user = await requireUser()
  if (!allowed.includes(user.role)) throw new Error("FORBIDDEN")
  
  // Return a session-like object for backward compatibility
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
