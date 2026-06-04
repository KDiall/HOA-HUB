import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { renderReceiptPDF } from "@/lib/pdf/receipt"

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return new Response("Unauthorized", { status: 401 })

  const { id } = await params

  const receipt = await prisma.receipt.findUnique({
    where: { saleId: id },
    include: { 
      sale: { 
        include: { 
          officer: true
        } 
      } 
    },
  })
  
  if (!receipt) return new Response("Not found", { status: 404 })

  // Role check: Sales Officer can only access own receipts
  if (session.user.role === "SALES_OFFICER" && receipt.sale.officerId !== session.user.id) {
    return new Response("Forbidden", { status: 403 })
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfBuffer = await renderReceiptPDF(receipt as any)
  const dl = new URL(req.url).searchParams.get("dl") === "1"

  return new Response(new Uint8Array(pdfBuffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": dl
        ? `attachment; filename="receipt-${receipt.receiptNumber}.pdf"`
        : `inline; filename="receipt-${receipt.receiptNumber}.pdf"`,
    },
  })
}
