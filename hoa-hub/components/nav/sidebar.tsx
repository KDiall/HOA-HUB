"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import type { Role } from "@prisma/client"
import {
  LayoutDashboard, Package, ShoppingCart, Receipt,
  Users, UserCog, FileText, Settings, LogOut, Menu,
} from "lucide-react"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"

interface SidebarProps {
  user: {
    id: string
    role: Role
    name?: string | null
    email?: string | null
    image?: string | null
  }
}

interface NavItem {
  name: string
  href: string
  icon: typeof LayoutDashboard
  roles: Role[]
}

const navigation: NavItem[] = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["SUPER_ADMIN", "SALES_OFFICER", "OUTREACH_OFFICER", "FINANCE_OFFICER"] },
  { name: "Inventory", href: "/inventory", icon: Package, roles: ["SUPER_ADMIN", "SALES_OFFICER", "FINANCE_OFFICER"] },
  { name: "Sales", href: "/sales", icon: ShoppingCart, roles: ["SUPER_ADMIN", "SALES_OFFICER", "FINANCE_OFFICER"] },
  { name: "Expenses", href: "/expenses", icon: Receipt, roles: ["SUPER_ADMIN", "FINANCE_OFFICER"] },
  { name: "Reports", href: "/reports", icon: FileText, roles: ["SUPER_ADMIN", "FINANCE_OFFICER"] },
  { name: "Team", href: "/team", icon: Users, roles: ["SUPER_ADMIN", "SALES_OFFICER", "OUTREACH_OFFICER", "FINANCE_OFFICER"] },
  { name: "Users", href: "/users", icon: UserCog, roles: ["SUPER_ADMIN"] },
  { name: "Settings", href: "/settings", icon: Settings, roles: ["SUPER_ADMIN", "SALES_OFFICER", "OUTREACH_OFFICER", "FINANCE_OFFICER"] },
]

function SidebarContent({ user, onNavClick }: { user: SidebarProps["user"]; onNavClick?: () => void }) {
  const pathname = usePathname()
  const router = useRouter()

  const handleSignOut = async () => {
    await fetch("/api/admin/logout", { method: "POST" })
    router.push("/login")
  }

  const filteredNav = navigation.filter((item) => item.roles.includes(user.role))

  return (
    <>
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpeg" alt="HOA Logo" className="w-10 h-10 rounded-xl object-cover" />
          <div>
            <h1 className="font-serif text-xl font-semibold tracking-tight">HOA Hub</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Her-Berty Wellness</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {filteredNav.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)

          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onNavClick}
              className={`group flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-soft"
                  : "text-foreground/70 hover:bg-secondary hover:text-foreground"
              }`}
            >
              <Icon className={`w-[18px] h-[18px] ${isActive ? "" : "text-foreground/50 group-hover:text-primary"}`} strokeWidth={1.75} />
              <span>{item.name}</span>
            </Link>
          )
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border space-y-3">
        <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-secondary/40">
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.image} alt={user.name || "User"} className="w-9 h-9 rounded-full object-cover" />
          ) : (
            <div className="w-9 h-9 rounded-full bg-primary/15 text-primary flex items-center justify-center font-medium">
              {(user.name || user.email || "?").charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user.name || user.email}</p>
            <p className="text-xs text-muted-foreground capitalize">
              {user.role.replace("_", " ").toLowerCase()}
            </p>
          </div>
        </div>

        <button
          onClick={handleSignOut}
          className="flex items-center gap-3 px-4 py-2.5 w-full text-sm text-foreground/70 hover:bg-secondary hover:text-foreground rounded-xl transition-colors"
        >
          <LogOut className="w-[18px] h-[18px]" strokeWidth={1.75} />
          <span>Sign out</span>
        </button>
      </div>
    </>
  )
}

export function Sidebar({ user }: SidebarProps) {
  return (
    <aside className="w-72 bg-sidebar text-sidebar-foreground min-h-screen flex flex-col border-r border-sidebar-border shrink-0">
      <SidebarContent user={user} />
    </aside>
  )
}

export function MobileNav({ user }: SidebarProps) {
  return (
    <Sheet>
      <div className="lg:hidden flex items-center justify-between px-4 h-14 bg-background border-b border-border sticky top-0 z-40">
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="text-foreground/70">
            <Menu className="w-5 h-5" />
            <span className="sr-only">Open menu</span>
          </Button>
        </SheetTrigger>
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpeg" alt="HOA Logo" className="w-8 h-8 rounded-lg object-cover" />
          <span className="font-serif text-lg font-semibold tracking-tight">HOA Hub</span>
        </div>
        <div className="w-10" />
      </div>
      <SheetContent side="left" className="p-0 w-72">
        <div className="flex flex-col h-full">
          <SidebarContent user={user} onNavClick={() => {
            const closeBtn = document.querySelector<HTMLButtonElement>('[data-slot="sheet-close"]')
            closeBtn?.click()
          }} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
