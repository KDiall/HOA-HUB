import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { renderReceiptPDF } from "@/lib/pdf/receipt"

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const session = await auth()
  if (!session) return new Response("Unauthorized", { status: 401 })

  const receipt = await prisma.receipt.findUnique({
    where: { id: params.id },
    include: { 
      sale: { 
        include: { 
          officer: true, 
          school: true 
        } 
      } 
    },
  })
  
  if (!receipt) return new Response("Not found", { status: 404 })

  // Role check: Sales Officer can only access own receipts
  if (session.user.role === "SALES_OFFICER" && receipt.sale.officerId !== session.user.id) {
    return new Response("Forbidden", { status: 403 })
  }

  const pdfBuffer = await renderReceiptPDF(receipt)
  const dl = new URL(req.url).searchParams.get("dl") === "1"

  return new Response(pdfBuffer as any, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": dl
        ? `attachment; filename="receipt-${receipt.receiptNumber}.pdf"`
        : `inline; filename="receipt-${receipt.receiptNumber}.pdf"`,
    },
  })
}
