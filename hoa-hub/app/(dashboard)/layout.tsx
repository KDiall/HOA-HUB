import { redirect } from "next/navigation"
import { Sidebar, MobileNav } from "@/components/nav/sidebar"
import { getCurrentUser } from "@/lib/kinde"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()

  if (!user) {
    redirect("/login")
  }

  if (!user.isActive) {
    redirect("/login?error=deactivated")
  }

  const userProp = {
    id: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    image: user.image,
  }

  return (
    <div className="min-h-dvh bg-background flex flex-col lg:flex-row">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex">
        <Sidebar user={userProp} />
      </div>

      {/* Mobile top bar + drawer */}
      <MobileNav user={userProp} />

      <main className="flex-1 p-4 sm:p-6 lg:p-10 overflow-auto">
        {children}
      </main>
    </div>
  )
}
