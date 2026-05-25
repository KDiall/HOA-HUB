import { prisma } from "@/lib/prisma"
import { notDeleted } from "@/lib/db-utils"

export async function GET(req: Request) {
  // Verify Vercel cron secret
  const authHeader = req.headers.get("authorization")
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 })
  }

  const pendingSales = await prisma.sale.findMany({
    where: {
      ...notDeleted,
      paymentStatus: { in: ["PENDING", "PARTIAL"] },
      OR: [
        { lastReminderSentAt: null },
        { lastReminderSentAt: { lt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) } },
      ],
    },
    include: { officer: true, school: true },
  })

  for (const sale of pendingSales) {
    await prisma.activityLog.create({
      data: {
        userId: sale.officerId,
        action: `Payment reminder: ${sale.saleCode} — ${sale.customerName} owes $${Number(sale.totalAmount).toFixed(2)}`,
        entityType: "Sale",
        entityId: sale.id,
      },
    })
    
    await prisma.sale.update({
      where: { id: sale.id },
      data: {
        lastReminderSentAt: new Date(),
        reminderCount: { increment: 1 },
      },
    })
  }

  return Response.json({ reminded: pendingSales.length })
}
