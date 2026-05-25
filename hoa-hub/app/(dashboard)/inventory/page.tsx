import { getInventory } from "./actions"
import { requireRole } from "@/lib/auth-utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Package, AlertTriangle } from "lucide-react"

export default async function InventoryPage() {
  await requireRole(["SUPER_ADMIN", "SALES_OFFICER", "FINANCE_OFFICER"])
  
  const inventory = await getInventory()
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-serif font-medium tracking-tight">Inventory</h1>
        <Link href="/inventory/batches">
          <Button variant="outline">View Batches</Button>
        </Link>
      </div>
      
      <div className="grid gap-4">
        {inventory.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-gray-500">
              <Package className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p>No inventory records yet</p>
              <p className="text-sm mt-2">Create a print batch to get started</p>
            </CardContent>
          </Card>
        ) : (
          inventory.map((item) => (
            <Card key={item.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle>{item.bookTitle}</CardTitle>
                  {item.availableStock < 20 && (
                    <div className="flex items-center gap-1 text-yellow-600 text-sm">
                      <AlertTriangle className="w-4 h-4" />
                      <span>Low Stock</span>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Total Printed</p>
                    <p className="text-lg font-semibold">{item.totalPrinted}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Total Sold</p>
                    <p className="text-lg font-semibold">{item.totalSold}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Reserved</p>
                    <p className="text-lg font-semibold">{item.reserved}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Damaged</p>
                    <p className="text-lg font-semibold">{item.damaged}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Available</p>
                    <p className={`text-lg font-semibold ${item.availableStock < 20 ? "text-yellow-600" : "text-green-600"}`}>
                      {item.availableStock}
                    </p>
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
