import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { notDeleted } from "@/lib/db-utils"
import { Prisma } from "@prisma/client"

export async function GET(req: Request) {
  const session = await auth()
  if (!session) return new Response("Unauthorized", { status: 401 })
  
  if (!["SUPER_ADMIN", "FINANCE_OFFICER"].includes(session.user.role)) {
    return new Response("Forbidden", { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const startDate = searchParams.get("startDate")
  const endDate = searchParams.get("endDate")

  const where: Prisma.SaleWhereInput = { ...notDeleted }
  
  if (startDate || endDate) {
    where.saleDate = {}
    if (startDate) where.saleDate.gte = new Date(startDate)
    if (endDate) where.saleDate.lte = new Date(endDate)
  }

  const sales = await prisma.sale.findMany({ where })

  const totalSales = sales.length
  const totalAmount = sales.reduce((sum, s) => sum + Number(s.totalAmount), 0)

  const byCategory: Record<string, { count: number; amount: number }> = {}
  const byPaymentStatus: Record<string, { count: number; amount: number }> = {}

  sales.forEach((sale) => {
    const cat = sale.category
    if (!byCategory[cat]) byCategory[cat] = { count: 0, amount: 0 }
    byCategory[cat].count++
    byCategory[cat].amount += Number(sale.totalAmount)

    const status = sale.paymentStatus
    if (!byPaymentStatus[status]) byPaymentStatus[status] = { count: 0, amount: 0 }
    byPaymentStatus[status].count++
    byPaymentStatus[status].amount += Number(sale.totalAmount)
  })

  return Response.json({
    totalSales,
    totalAmount,
    byCategory,
    byPaymentStatus,
    sales,
  })
}
