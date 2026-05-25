"use server"

import { prisma } from "@/lib/prisma"
import { requireRole } from "@/lib/auth-utils"
import { computeSaleTotal } from "@/lib/compute"
import { generateCode } from "@/lib/generate-code"
import { notDeleted } from "@/lib/db-utils"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const CreateSaleSchema = z.object({
  customerName: z.string().min(1),
  phoneNumber: z.string().optional(),
  schoolId: z.string().optional(),
  organization: z.string().optional(),
  category: z.enum(["INDIVIDUAL", "SCHOOL_BULK", "NGO_PURCHASE", "EVENT_SALE", "DONATION_ORDER"]),
  quantityPurchased: z.number().int().positive(),
  unitPrice: z.number().positive(),
  discount: z.number().default(0),
  paymentMethod: z.enum(["CASH", "MOBILE_MONEY", "BANK_TRANSFER", "OTHER"]),
  paymentStatus: z.enum(["PAID", "PENDING", "PARTIAL", "CANCELLED"]),
  deliveryStatus: z.enum(["PENDING", "DELIVERED", "RETURNED"]),
  notes: z.string().optional(),
})

export async function createSale(formData: unknown) {
  const session = await requireRole(["SUPER_ADMIN", "SALES_OFFICER"])
  
  const data = CreateSaleSchema.parse(formData)
  const totalAmount = computeSaleTotal(data.unitPrice, data.quantityPurchased, data.discount)
  
  // Check stock
  const inventory = await prisma.inventory.findFirst({
    where: { bookTitle: "Her-Berty" }
  })
  
  if (!inventory) {
    throw new Error("No inventory found")
  }
  
  const available = inventory.totalPrinted - inventory.totalSold - inventory.reserved - inventory.damaged
  if (available < data.quantityPurchased) {
    throw new Error(`Insufficient stock. Only ${available} units available`)
  }
  
  const result = await prisma.$transaction(async (tx) => {
    const sale = await tx.sale.create({
      data: {
        ...data,
        totalAmount,
        officerId: session.user.id,
        saleCode: await generateCode("SALE", tx),
      }
    })
    
    await tx.receipt.create({
      data: {
        saleId: sale.id,
        receiptNumber: await generateCode("HB-REC", tx),
      }
    })
    
    await tx.inventory.update({
      where: { id: inventory.id },
      data: { totalSold: { increment: data.quantityPurchased } }
    })
    
    await tx.activityLog.create({
      data: {
        userId: session.user.id,
        action: `Created sale ${sale.saleCode}`,
        entityType: "Sale",
        entityId: sale.id,
      }
    })
    
    // Create revenue if paid
    if (data.paymentStatus === "PAID") {
      await tx.revenue.create({
        data: {
          revenueCode: await generateCode("REV", tx),
          source: "BOOK_SALES",
          amount: totalAmount,
          revenueDate: new Date(),
          paymentMethod: data.paymentMethod,
          saleId: sale.id,
        }
      })
    }
    
    return sale
  })
  
  revalidatePath("/sales")
  revalidatePath("/dashboard")
  
  return result
}

export async function getSales(filters?: { paymentStatus?: string; schoolId?: string; officerId?: string }) {
  const session = await requireRole(["SUPER_ADMIN", "SALES_OFFICER", "FINANCE_OFFICER"])
  
  const where: any = { ...notDeleted }
  
  // SALES_OFFICER can only see own sales
  if (session.user.role === "SALES_OFFICER") {
    where.officerId = session.user.id
  }
  
  if (filters?.paymentStatus) {
    where.paymentStatus = filters.paymentStatus
  }
  
  if (filters?.schoolId) {
    where.schoolId = filters.schoolId
  }
  
  if (filters?.officerId && session.user.role !== "SALES_OFFICER") {
    where.officerId = filters.officerId
  }
  
  return prisma.sale.findMany({
    where,
    include: {
      officer: { select: { name: true, email: true } },
      school: { select: { name: true } },
      receipt: { select: { receiptNumber: true } }
    },
    orderBy: { createdAt: "desc" }
  })
}

export async function updatePaymentStatus(saleId: string, newStatus: string) {
  await requireRole(["SUPER_ADMIN", "FINANCE_OFFICER"])
  
  const sale = await prisma.sale.findUnique({ where: { id: saleId } })
  if (!sale) throw new Error("Sale not found")
  
  const wasPaid = sale.paymentStatus === "PAID"
  const isNowPaid = newStatus === "PAID"
  
  await prisma.$transaction(async (tx) => {
    await tx.sale.update({
      where: { id: saleId },
      data: { paymentStatus: newStatus as any }
    })
    
    // Create revenue if newly marked as paid
    if (!wasPaid && isNowPaid) {
      await tx.revenue.create({
        data: {
          revenueCode: await generateCode("REV", tx),
          source: "BOOK_SALES",
          amount: sale.totalAmount,
          revenueDate: new Date(),
          paymentMethod: sale.paymentMethod,
          saleId: sale.id,
        }
      })
    }
  })
  
  revalidatePath("/sales")
  revalidatePath("/dashboard")
}
