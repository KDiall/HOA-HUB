// Kinde-backed shim that mimics the NextAuth `auth()` API for backward compatibility
import { getCurrentUser } from "@/lib/kinde"

export async function auth() {
  const user = await getCurrentUser()
  if (!user) return null
  return {
    user: {
      id: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
      image: user.image,
    },
  }
}
