import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { notDeleted } from "@/lib/db-utils"
import { Prisma, ExpenseCategory } from "@prisma/client"

export async function GET(req: Request) {
  const session = await auth()
  if (!session) return new Response("Unauthorized", { status: 401 })
  
  if (!["SUPER_ADMIN", "FINANCE_OFFICER"].includes(session.user.role)) {
    return new Response("Forbidden", { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const startDate = searchParams.get("startDate")
  const endDate = searchParams.get("endDate")
  const category = searchParams.get("category")

  const where: Prisma.ExpenseWhereInput = { ...notDeleted }
  
  if (startDate || endDate) {
    where.expenseDate = {}
    if (startDate) where.expenseDate.gte = new Date(startDate)
    if (endDate) where.expenseDate.lte = new Date(endDate)
  }
  
  if (category) where.category = category as ExpenseCategory

  const expenses = await prisma.expense.findMany({
    where,
    include: { submittedBy: { select: { name: true, email: true } } },
    orderBy: { expenseDate: "desc" },
  })

  const totalExpenses = expenses
    .filter(e => e.status === "APPROVED")
    .reduce((sum, e) => sum + Number(e.amount), 0)

  const byCategory: Record<string, { count: number; amount: number }> = {}
  const byStatus: Record<string, { count: number; amount: number }> = {}

  expenses.forEach((expense) => {
    const cat = expense.category
    if (!byCategory[cat]) byCategory[cat] = { count: 0, amount: 0 }
    byCategory[cat].count++
    if (expense.status === "APPROVED") {
      byCategory[cat].amount += Number(expense.amount)
    }

    const status = expense.status
    if (!byStatus[status]) byStatus[status] = { count: 0, amount: 0 }
    byStatus[status].count++
    byStatus[status].amount += Number(expense.amount)
  })

  return Response.json({
    totalExpenses,
    byCategory,
    byStatus,
    expenses,
  })
}
