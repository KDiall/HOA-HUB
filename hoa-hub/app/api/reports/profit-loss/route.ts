import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { notDeleted } from "@/lib/db-utils"
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns"

export async function GET() {
  const session = await auth()
  if (!session) return new Response("Unauthorized", { status: 401 })
  
  if (!["SUPER_ADMIN", "FINANCE_OFFICER"].includes(session.user.role)) {
    return new Response("Forbidden", { status: 403 })
  }

  // Get last 12 months of data
  const months = []
  for (let i = 11; i >= 0; i--) {
    const date = subMonths(new Date(), i)
    months.push({
      start: startOfMonth(date),
      end: endOfMonth(date),
      label: format(date, "MMM yyyy"),
    })
  }

  const monthlyData = await Promise.all(
    months.map(async (month) => {
      const revenue = await prisma.revenue.aggregate({
        where: {
          revenueDate: { gte: month.start, lte: month.end },
        },
        _sum: { amount: true },
      })

      const expenses = await prisma.expense.aggregate({
        where: {
          expenseDate: { gte: month.start, lte: month.end },
          status: "APPROVED",
          ...notDeleted,
        },
        _sum: { amount: true },
      })

      const rev = Number(revenue._sum.amount || 0)
      const exp = Number(expenses._sum.amount || 0)

      return {
        month: month.label,
        revenue: rev,
        expenses: exp,
        profit: rev - exp,
      }
    })
  )

  const totalRevenue = monthlyData.reduce((sum, m) => sum + m.revenue, 0)
  const totalExpenses = monthlyData.reduce((sum, m) => sum + m.expenses, 0)

  return Response.json({
    totalRevenue,
    totalExpenses,
    netProfit: totalRevenue - totalExpenses,
    monthlyData,
  })
}
