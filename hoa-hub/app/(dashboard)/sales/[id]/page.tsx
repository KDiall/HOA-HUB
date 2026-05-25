import { getSales } from "../actions"
import { requireRole } from "@/lib/auth-utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { format } from "date-fns"
import { ArrowLeft, Receipt, FileText } from "lucide-react"

interface SaleDetailPageProps {
  params: { id: string }
}

export default async function SaleDetailPage({ params }: SaleDetailPageProps) {
  await requireRole(["SUPER_ADMIN", "SALES_OFFICER", "FINANCE_OFFICER"])
  
  const sales = await getSales()
  const sale = sales.find((s: any) => s.id === params.id)
  
  if (!sale) {
    return <div>Sale not found</div>
  }
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case "PAID": return "bg-green-100 text-green-800"
      case "PENDING": return "bg-orange-100 text-orange-800"
      case "PARTIAL": return "bg-blue-100 text-blue-800"
      default: return "bg-gray-100 text-gray-800"
    }
  }
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Link href="/sales">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <h1 className="text-3xl font-serif font-medium tracking-tight">{sale.saleCode}</h1>
        </div>
        
        <div className="flex gap-2">
          <Link href={`/sales/${sale.id}/receipt`}>
            <Button variant="outline">
              <Receipt className="w-4 h-4 mr-2" />
              View Receipt
            </Button>
          </Link>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Customer Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <p className="text-sm text-gray-500">Name</p>
              <p className="font-medium">{sale.customerName}</p>
            </div>
            {sale.phoneNumber && (
              <div>
                <p className="text-sm text-gray-500">Phone</p>
                <p>{sale.phoneNumber}</p>
              </div>
            )}
            {sale.school && (
              <div>
                <p className="text-sm text-gray-500">School</p>
                <p>{sale.school.name}</p>
              </div>
            )}
            {sale.organization && (
              <div>
                <p className="text-sm text-gray-500">Organization</p>
                <p>{sale.organization}</p>
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Sale Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <p className="text-sm text-gray-500">Category</p>
              <p>{sale.category.replace("_", " ")}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Sale Date</p>
              <p>{format(sale.saleDate, "MMM d, yyyy")}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Sales Officer</p>
              <p>{sale.officer?.name || sale.officer?.email}</p>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Order Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div>
              <p className="text-sm text-gray-500">Quantity</p>
              <p className="font-medium">{sale.quantityPurchased}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Unit Price</p>
              <p className="font-medium">${Number(sale.unitPrice).toFixed(2)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Discount</p>
              <p className="font-medium">${Number(sale.discount).toFixed(2)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Amount</p>
              <p className="font-bold text-primary">${Number(sale.totalAmount).toFixed(2)}</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
            <div>
              <p className="text-sm text-gray-500">Payment Method</p>
              <p>{sale.paymentMethod.replace("_", " ")}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Payment Status</p>
              <Badge className={getStatusColor(sale.paymentStatus)}>
                {sale.paymentStatus}
              </Badge>
            </div>
            <div>
              <p className="text-sm text-gray-500">Delivery Status</p>
              <p>{sale.deliveryStatus}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Receipt Number</p>
              <p>{sale.receipt?.receiptNumber || "N/A"}</p>
            </div>
          </div>
          
          {sale.notes && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm text-gray-500">Notes</p>
              <p>{sale.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
