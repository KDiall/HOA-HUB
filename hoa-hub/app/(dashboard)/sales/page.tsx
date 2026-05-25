import { getSales } from "./actions"
import { getSchools } from "../schools/actions"
import { requireRole } from "@/lib/auth-utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { format } from "date-fns"

export default async function SalesPage({
  searchParams
}: {
  searchParams: { [key: string]: string | undefined }
}) {
  const session = await requireRole(["SUPER_ADMIN", "SALES_OFFICER", "FINANCE_OFFICER"])
  
  const filters = {
    paymentStatus: searchParams.paymentStatus,
    schoolId: searchParams.schoolId,
  }
  
  const [sales, schools] = await Promise.all([
    getSales(filters),
    getSchools()
  ])
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case "PAID": return "bg-green-100 text-green-800"
      case "PENDING": return "bg-orange-100 text-orange-800"
      case "PARTIAL": return "bg-blue-100 text-blue-800"
      case "CANCELLED": return "bg-red-100 text-red-800"
      default: return "bg-gray-100 text-gray-800"
    }
  }
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-serif font-medium tracking-tight">Sales</h1>
        {session.user.role !== "FINANCE_OFFICER" && (
          <Link href="/sales/new">
            <Button className="bg-primary hover:bg-primary/90">New Sale</Button>
          </Link>
        )}
      </div>
      
      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <form className="flex gap-4 flex-wrap">
            <select name="paymentStatus" className="border rounded px-3 py-2">
              <option value="">All Payment Status</option>
              <option value="PAID">Paid</option>
              <option value="PENDING">Pending</option>
              <option value="PARTIAL">Partial</option>
            </select>
            
            <select name="schoolId" className="border rounded px-3 py-2">
              <option value="">All Schools</option>
              {schools.map(school => (
                <option key={school.id} value={school.id}>{school.name}</option>
              ))}
            </select>
            
            <Button type="submit" variant="outline">Filter</Button>
            <Link href="/sales">
              <Button type="button" variant="ghost">Clear</Button>
            </Link>
          </form>
        </CardContent>
      </Card>
      
      {/* Sales List */}
      <div className="space-y-4">
        {sales.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-gray-500">
              <p>No sales recorded yet</p>
            </CardContent>
          </Card>
        ) : (
          sales.map((sale) => (
            <Card key={sale.id}>
              <CardContent className="p-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{sale.saleCode}</span>
                      <Badge className={getStatusColor(sale.paymentStatus)}>
                        {sale.paymentStatus}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      {sale.customerName} • {format(sale.saleDate, "MMM d, yyyy")}
                    </p>
                    {sale.school && (
                      <p className="text-xs text-gray-400">School: {sale.school.name}</p>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-semibold">${Number(sale.totalAmount).toFixed(2)}</p>
                      <p className="text-xs text-gray-500">{sale.quantityPurchased} units</p>
                    </div>
                    
                    <Link href={`/sales/${sale.id}/receipt`}>
                      <Button variant="outline" size="sm">View Receipt</Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
