import { redirect } from "next/navigation"
import { Sidebar } from "@/components/nav/sidebar"
import { getCurrentUser } from "@/lib/kinde"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()
  
  if (!user) {
    redirect("/api/auth/login")
  }
  
  if (!user.isActive) {
    redirect("/login?error=deactivated")
  }

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar
        user={{
          id: user.id,
          role: user.role,
          name: user.name,
          email: user.email,
          image: user.image,
        }}
      />
      <main className="flex-1 p-6 lg:p-10 overflow-auto">
        {children}
      </main>
    </div>
  )
}
