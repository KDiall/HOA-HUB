import { prisma } from "@/lib/prisma"
import { notDeleted } from "@/lib/db-utils"
import { Card, CardContent } from "@/components/ui/card"
import { requireRole } from "@/lib/auth-utils"
import { format } from "date-fns"
import Link from "next/link"
import { BookOpen, ShoppingBag, TrendingUp, Clock, Sparkles, AlertCircle, CalendarHeart, ArrowUpRight } from "lucide-react"

async function getDashboardData() {
  const inventory = await prisma.inventory.findFirst()
  
  const totalRevenue = await prisma.revenue.aggregate({
    _sum: { amount: true }
  })
  
  const totalExpenses = await prisma.expense.aggregate({
    where: { status: "APPROVED", ...notDeleted },
    _sum: { amount: true }
  })
  
  const pendingPayments = await prisma.sale.count({
    where: { paymentStatus: { in: ["PENDING", "PARTIAL"] }, ...notDeleted }
  })
  
  const schoolsReached = await prisma.school.count({
    where: { pipelineStatus: { not: "NEW_LEAD" }, ...notDeleted }
  })
  
  const lowStockItems = await prisma.inventory.findMany({
    where: {
      totalPrinted: { gt: 0 }
    }
  })
  
  const lowStock = lowStockItems.filter(item => {
    const available = item.totalPrinted - item.totalSold - item.reserved - item.damaged
    return available < 20
  })
  
  const followUps = await prisma.outreachLog.findMany({
    where: {
      followUpDate: { lte: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), gte: new Date() }
    },
    include: { school: true },
    orderBy: { followUpDate: "asc" },
    take: 5
  })
  
  const recentReminders = await prisma.activityLog.findMany({
    where: {
      entityType: "Sale",
      action: { contains: "reminder" },
      createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    },
    orderBy: { createdAt: "desc" },
    take: 5
  })
  
  return {
    inventory,
    totalRevenue: totalRevenue._sum.amount || 0,
    totalExpenses: totalExpenses._sum.amount || 0,
    pendingPayments,
    schoolsReached,
    lowStock,
    followUps,
    recentReminders
  }
}

export default async function DashboardPage() {
  const session = await requireRole(["SUPER_ADMIN", "SALES_OFFICER", "OUTREACH_OFFICER", "FINANCE_OFFICER"])
  
  const data = await getDashboardData()
  const netProfit = Number(data.totalRevenue) - Number(data.totalExpenses)
  const firstName = session.user.name?.split(" ")[0] || "there"
  
  const kpis = [
    {
      label: "Books Printed",
      value: data.inventory?.totalPrinted || 0,
      icon: BookOpen,
      tone: "rose",
    },
    {
      label: "Books Sold",
      value: data.inventory?.totalSold || 0,
      icon: ShoppingBag,
      tone: "champagne",
    },
    {
      label: "Net Profit",
      value: `$${netProfit.toFixed(2)}`,
      icon: TrendingUp,
      tone: netProfit >= 0 ? "emerald" : "destructive",
    },
    {
      label: "Pending Payments",
      value: data.pendingPayments,
      icon: Clock,
      tone: "mauve",
    },
  ] as const
  
  const toneStyles: Record<string, string> = {
    rose: "bg-secondary text-primary",
    champagne: "bg-amber-50 text-amber-700",
    emerald: "bg-emerald-50 text-emerald-700",
    destructive: "bg-red-50 text-red-700",
    mauve: "bg-purple-50 text-purple-700",
  }
  
  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Hero header */}
      <div className="bg-hero-gradient rounded-3xl p-8 lg:p-10 relative overflow-hidden shadow-soft">
        <div className="absolute -top-10 -right-10 w-64 h-64 rounded-full bg-rose-200/40 blur-3xl" />
        <div className="absolute bottom-0 left-1/2 w-72 h-72 rounded-full bg-amber-100/40 blur-3xl" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/60 backdrop-blur-sm text-xs font-medium text-primary">
              <Sparkles className="w-3 h-3" />
              {format(new Date(), "EEEE, MMMM d")}
            </div>
            <h1 className="text-4xl lg:text-5xl font-serif font-medium tracking-tight text-foreground">
              Welcome back, <span className="italic text-gradient-rose">{firstName}</span>
            </h1>
            <p className="text-muted-foreground max-w-lg">
              Here's a quick look at how Her-Berty is doing today.
            </p>
          </div>
          <Link href="/sales/new">
            <button className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition shadow-soft">
              New sale
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon
          return (
            <Card key={kpi.label} className="border-border/60 shadow-soft bg-card hover:shadow-soft-lg transition-shadow">
              <CardContent className="p-6">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-4 ${toneStyles[kpi.tone]}`}>
                  <Icon className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <p className="text-sm text-muted-foreground">{kpi.label}</p>
                <p className="text-3xl font-serif font-medium mt-1 tracking-tight">{kpi.value}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Alerts & follow-ups */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 border-border/60 shadow-soft">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-serif text-xl font-medium tracking-tight">Things that need your attention</h3>
                <p className="text-sm text-muted-foreground mt-0.5">A gentle nudge from your hub.</p>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-secondary flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-primary" strokeWidth={1.75} />
              </div>
            </div>

            <div className="space-y-3">
              {data.lowStock.length > 0 && (
                <div className="p-4 bg-amber-50/60 border border-amber-200/60 rounded-2xl flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4 text-amber-700" strokeWidth={1.75} />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-amber-900">Low stock</p>
                    <p className="text-sm text-amber-800/80 mt-0.5">
                      {data.lowStock.length} book{data.lowStock.length > 1 ? "s" : ""} below 20 units. Time for a reprint?
                    </p>
                  </div>
                  <Link href="/inventory" className="text-xs font-medium text-amber-900 hover:underline shrink-0">
                    View
                  </Link>
                </div>
              )}

              {data.pendingPayments > 0 && (
                <div className="p-4 bg-rose-50/60 border border-rose-200/60 rounded-2xl flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-rose-100 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4 text-rose-700" strokeWidth={1.75} />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-rose-900">Pending payments</p>
                    <p className="text-sm text-rose-800/80 mt-0.5">
                      {data.pendingPayments} sale{data.pendingPayments > 1 ? "s" : ""} awaiting payment.
                    </p>
                  </div>
                  <Link href="/sales?paymentStatus=PENDING" className="text-xs font-medium text-rose-900 hover:underline shrink-0">
                    View
                  </Link>
                </div>
              )}

              {data.followUps.map((followUp) => (
                <div key={followUp.id} className="p-4 bg-purple-50/60 border border-purple-200/60 rounded-2xl flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-100 flex items-center justify-center shrink-0">
                    <CalendarHeart className="w-4 h-4 text-purple-700" strokeWidth={1.75} />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-purple-900">Follow-up due</p>
                    <p className="text-sm text-purple-800/80 mt-0.5">
                      {followUp.school.name} • {format(followUp.followUpDate!, "MMM d, yyyy")}
                    </p>
                  </div>
                </div>
              ))}

              {data.lowStock.length === 0 && data.pendingPayments === 0 && data.followUps.length === 0 && (
                <div className="text-center py-12 px-6 rounded-2xl bg-secondary/30 border border-dashed border-border">
                  <Sparkles className="w-8 h-8 text-primary mx-auto mb-3" strokeWidth={1.5} />
                  <p className="font-serif text-lg font-medium">All caught up!</p>
                  <p className="text-sm text-muted-foreground mt-1">Nothing urgent right now. Lovely work.</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quick stats card */}
        <Card className="border-border/60 shadow-soft bg-gradient-to-br from-secondary/40 to-card">
          <CardContent className="p-6">
            <h3 className="font-serif text-xl font-medium tracking-tight">Quick stats</h3>
            <p className="text-sm text-muted-foreground mt-0.5 mb-6">This month at a glance.</p>

            <div className="space-y-5">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Total Revenue</p>
                <p className="text-2xl font-serif font-medium mt-1">${Number(data.totalRevenue).toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Total Expenses</p>
                <p className="text-2xl font-serif font-medium mt-1">${Number(data.totalExpenses).toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Schools Reached</p>
                <p className="text-2xl font-serif font-medium mt-1">{data.schoolsReached}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
