"use server"

import { prisma } from "@/lib/prisma"
import { requireRole } from "@/lib/auth-utils"
import { computeBatchTotalCost } from "@/lib/compute"
import { generateCode } from "@/lib/generate-code"
import { notDeleted } from "@/lib/db-utils"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const CreateBatchSchema = z.object({
  bookTitle: z.string().min(1),
  printingDate: z.string().datetime(),
  printerName: z.string().min(1),
  quantityPrinted: z.number().int().positive(),
  costPerUnit: z.number().positive(),
  deliveryDate: z.string().datetime().optional(),
  notes: z.string().optional(),
})

export async function createPrintBatch(formData: unknown) {
  await requireRole(["SUPER_ADMIN", "SALES_OFFICER"])
  
  const data = CreateBatchSchema.parse(formData)
  const totalCost = computeBatchTotalCost(data.costPerUnit, data.quantityPrinted)
  
  await prisma.$transaction(async (tx) => {
    await tx.printBatch.create({
      data: {
        ...data,
        printingDate: new Date(data.printingDate),
        deliveryDate: data.deliveryDate ? new Date(data.deliveryDate) : null,
        totalCost,
        batchCode: await generateCode("BATCH", tx),
      }
    })
    
    await tx.inventory.upsert({
      where: { bookTitle: data.bookTitle },
      update: { totalPrinted: { increment: data.quantityPrinted } },
      create: { bookTitle: data.bookTitle, totalPrinted: data.quantityPrinted },
    })
  })
  
  revalidatePath("/inventory")
  revalidatePath("/inventory/batches")
  revalidatePath("/dashboard")
}

export async function getInventory() {
  await requireRole(["SUPER_ADMIN", "SALES_OFFICER", "FINANCE_OFFICER"])
  
  const inventory = await prisma.inventory.findMany({
    orderBy: { bookTitle: "asc" }
  })
  
  return inventory.map(item => ({
    ...item,
    availableStock: item.totalPrinted - item.totalSold - item.reserved - item.damaged
  }))
}

export async function getPrintBatches() {
  await requireRole(["SUPER_ADMIN", "SALES_OFFICER", "FINANCE_OFFICER"])
  
  return prisma.printBatch.findMany({
    where: notDeleted,
    orderBy: { createdAt: "desc" }
  })
}

export async function markDamaged(id: string, quantity: number) {
  await requireRole(["SUPER_ADMIN"])
  
  await prisma.inventory.update({
    where: { id },
    data: { damaged: { increment: quantity } }
  })
  
  revalidatePath("/inventory")
  revalidatePath("/dashboard")
}
