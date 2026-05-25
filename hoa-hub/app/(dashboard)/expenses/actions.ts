"use server"

import { prisma } from "@/lib/prisma"
import { requireRole } from "@/lib/auth-utils"
import { generateCode } from "@/lib/generate-code"
import { notDeleted } from "@/lib/db-utils"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const CreateExpenseSchema = z.object({
  category: z.enum(["TRANSPORT", "PRINTING", "PACKAGING", "MARKETING", "INTERNET_DATA", "FEEDING", "EVENT_COSTS", "TEAM_STIPENDS", "MISCELLANEOUS"]),
  amount: z.number().positive(),
  vendor: z.string().optional(),
  expenseDate: z.string().datetime(),
  description: z.string().optional(),
  receiptUrl: z.string().optional(),
})

export async function createExpense(formData: unknown) {
  const session = await requireRole(["SUPER_ADMIN", "FINANCE_OFFICER"])
  
  const data = CreateExpenseSchema.parse(formData)
  
  const expense = await prisma.expense.create({
    data: {
      ...data,
      expenseDate: new Date(data.expenseDate),
      expenseCode: await generateCode("EXP", prisma),
      submittedById: session.user.id,
    }
  })
  
  revalidatePath("/expenses")
  revalidatePath("/dashboard")
  
  return expense
}

export async function getExpenses() {
  await requireRole(["SUPER_ADMIN", "FINANCE_OFFICER"])
  
  return prisma.expense.findMany({
    where: notDeleted,
    include: {
      submittedBy: { select: { name: true, email: true } }
    },
    orderBy: { expenseDate: "desc" }
  })
}

export async function approveExpense(id: string) {
  const session = await requireRole(["SUPER_ADMIN", "FINANCE_OFFICER"])
  
  await prisma.expense.update({
    where: { id },
    data: {
      status: "APPROVED",
      approvedById: session.user.id,
    }
  })
  
  revalidatePath("/expenses")
  revalidatePath("/reports/profit-loss")
}

export async function softDeleteExpense(id: string) {
  await requireRole(["SUPER_ADMIN"])
  
  await prisma.expense.update({
    where: { id },
    data: { deletedAt: new Date() }
  })
  
  revalidatePath("/expenses")
}
