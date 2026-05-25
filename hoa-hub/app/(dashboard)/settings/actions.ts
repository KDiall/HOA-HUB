"use server"

import { prisma } from "@/lib/prisma"
import { requireRole } from "@/lib/auth-utils"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const CreateUserSchema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
  role: z.enum(["SUPER_ADMIN", "SALES_OFFICER", "OUTREACH_OFFICER", "FINANCE_OFFICER"]),
})

export async function createUser(formData: unknown) {
  await requireRole(["SUPER_ADMIN"])
  
  const data = CreateUserSchema.parse(formData)
  
  const user = await prisma.user.create({
    data: {
      ...data,
      isActive: true,
    }
  })
  
  revalidatePath("/settings")
  return user
}

export async function getAllUsers() {
  await requireRole(["SUPER_ADMIN"])
  
  return prisma.user.findMany({
    orderBy: { createdAt: "desc" }
  })
}

export async function toggleUserStatus(id: string, isActive: boolean) {
  await requireRole(["SUPER_ADMIN"])
  
  await prisma.user.update({
    where: { id },
    data: { isActive }
  })
  
  revalidatePath("/settings")
}

export async function updateUserRole(id: string, role: string) {
  await requireRole(["SUPER_ADMIN"])
  
  await prisma.user.update({
    where: { id },
    data: { role: role as any }
  })
  
  revalidatePath("/settings")
}
