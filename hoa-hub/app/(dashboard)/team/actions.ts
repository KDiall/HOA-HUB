"use server"

import { prisma } from "@/lib/prisma"
import { requireRole } from "@/lib/auth-utils"
import { notDeleted } from "@/lib/db-utils"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { Prisma, TaskStatus } from "@prisma/client"

const CreateTaskSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  deadline: z.string().datetime().optional(),
  assigneeId: z.string().optional(),
})

export async function createTask(formData: unknown) {
  const session = await requireRole(["SUPER_ADMIN"])
  
  const data = CreateTaskSchema.parse(formData)
  
  const task = await prisma.task.create({
    data: {
      ...data,
      creatorId: session.user.id,
      deadline: data.deadline ? new Date(data.deadline) : null,
    }
  })
  
  revalidatePath("/team")
  return task
}

export async function getTasks() {
  const session = await requireRole(["SUPER_ADMIN", "SALES_OFFICER", "OUTREACH_OFFICER", "FINANCE_OFFICER"])
  
  const where: Prisma.TaskWhereInput = { ...notDeleted }
  
  // Non-admins only see their own tasks
  if (session.user.role !== "SUPER_ADMIN") {
    where.assigneeId = session.user.id
  }
  
  return prisma.task.findMany({
    where,
    include: {
      assignee: { select: { name: true, email: true } },
      creator: { select: { name: true, email: true } }
    },
    orderBy: { createdAt: "desc" }
  })
}

export async function updateTaskStatus(id: string, status: string) {
  const session = await requireRole(["SUPER_ADMIN", "SALES_OFFICER", "OUTREACH_OFFICER", "FINANCE_OFFICER"])
  
  const task = await prisma.task.findUnique({ where: { id } })
  if (!task) throw new Error("Task not found")
  
  // Non-admins can only update tasks assigned to them
  if (session.user.role !== "SUPER_ADMIN" && task.assigneeId !== session.user.id) {
    throw new Error("Forbidden")
  }
  
  await prisma.task.update({
    where: { id },
    data: { status: status as TaskStatus }
  })
  
  revalidatePath("/team")
}

export async function getUsers() {
  await requireRole(["SUPER_ADMIN"])
  
  return prisma.user.findMany({
    where: { isActive: true },
    select: { id: true, name: true, email: true, role: true },
    orderBy: { name: "asc" }
  })
}
