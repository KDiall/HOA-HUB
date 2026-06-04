import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: Request) {
  const session = await auth()
  if (!session) return new Response("Unauthorized", { status: 401 })
  
  if (!["SUPER_ADMIN", "FINANCE_OFFICER"].includes(session.user.role)) {
    return new Response("Forbidden", { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const startDate = searchParams.get("startDate")
  const endDate = searchParams.get("endDate")

  const revenues = await prisma.revenue.findMany({
    where: {
      ...(startDate || endDate ? {
        revenueDate: {
          ...(startDate ? { gte: new Date(startDate) } : {}),
          ...(endDate ? { lte: new Date(endDate) } : {}),
        },
      } : {}),
    },
    orderBy: { revenueDate: "desc" },
  })

  const totalRevenue = revenues.reduce((sum: number, r) => sum + Number(r.amount), 0)

  const bySource: Record<string, { count: number; amount: number }> = {}

  revenues.forEach((revenue) => {
    const src = revenue.source
    if (!bySource[src]) bySource[src] = { count: 0, amount: 0 }
    bySource[src].count++
    bySource[src].amount += Number(revenue.amount)
  })

  return Response.json({
    totalRevenue,
    bySource,
    revenues,
  })
}
