"use server"

import { prisma } from "@/lib/prisma"
import { requireRole } from "@/lib/auth-utils"
import { notDeleted } from "@/lib/db-utils"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const CreateSchoolSchema = z.object({
  name: z.string().min(1),
  address: z.string().optional(),
  contactPerson: z.string().optional(),
  phoneNumber: z.string().optional(),
  email: z.string().email().optional(),
  studentPopulation: z.number().int().optional(),
  schoolType: z.enum(["PUBLIC", "PRIVATE"]),
  pipelineStatus: z.enum(["NEW_LEAD", "CONTACTED", "INTERESTED", "NEGOTIATING", "CONFIRMED", "CLOSED"]),
  notes: z.string().optional(),
})

export async function createSchool(formData: unknown) {
  await requireRole(["SUPER_ADMIN", "OUTREACH_OFFICER"])
  
  const data = CreateSchoolSchema.parse(formData)
  
  const school = await prisma.school.create({ data })
  
  revalidatePath("/schools")
  return school
}

export async function getSchools() {
  await requireRole(["SUPER_ADMIN", "OUTREACH_OFFICER", "SALES_OFFICER", "FINANCE_OFFICER"])
  
  return prisma.school.findMany({
    where: notDeleted,
    orderBy: { name: "asc" }
  })
}

export async function getSchool(id: string) {
  await requireRole(["SUPER_ADMIN", "OUTREACH_OFFICER", "SALES_OFFICER", "FINANCE_OFFICER"])
  
  return prisma.school.findUnique({
    where: { id },
    include: {
      outreachLogs: { orderBy: { loggedAt: "desc" } },
      sales: {
        where: notDeleted,
        orderBy: { saleDate: "desc" },
        include: { receipt: true }
      }
    }
  })
}

export async function updateSchoolPipeline(id: string, status: string) {
  await requireRole(["SUPER_ADMIN", "OUTREACH_OFFICER"])
  
  await prisma.school.update({
    where: { id },
    data: { pipelineStatus: status as any }
  })
  
  revalidatePath("/schools")
  revalidatePath(`/schools/${id}`)
}

export async function logOutreachActivity(schoolId: string, activity: string, followUpDate?: string) {
  const session = await requireRole(["SUPER_ADMIN", "OUTREACH_OFFICER"])
  
  await prisma.outreachLog.create({
    data: {
      schoolId,
      officerId: session.user.id,
      activity,
      followUpDate: followUpDate ? new Date(followUpDate) : null,
    }
  })
  
  revalidatePath(`/schools/${schoolId}`)
  revalidatePath("/dashboard")
}
