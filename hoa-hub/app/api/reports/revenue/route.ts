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

  const where: any = {}
  
  if (startDate || endDate) {
    where.revenueDate = {}
    if (startDate) where.revenueDate.gte = new Date(startDate)
    if (endDate) where.revenueDate.lte = new Date(endDate)
  }

  const revenues = await prisma.revenue.findMany({
    where,
    include: { sale: { select: { saleCode: true, customerName: true } } },
    orderBy: { revenueDate: "desc" },
  })

  const totalRevenue = revenues.reduce((sum: number, r: any) => sum + Number(r.amount), 0)

  const bySource: Record<string, { count: number; amount: number }> = {}

  revenues.forEach((revenue: any) => {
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
