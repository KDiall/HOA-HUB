import { getInventory, getPrintBatches } from "./actions"
import { requireRole } from "@/lib/auth-utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import Link from "next/link"
import { Package, AlertTriangle } from "lucide-react"
import { format } from "date-fns"

export default async function InventoryPage() {
  await requireRole(["SUPER_ADMIN", "SALES_OFFICER", "FINANCE_OFFICER"])

  const [inventory, batches] = await Promise.all([
    getInventory(),
    getPrintBatches(),
  ])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <h1 className="text-3xl font-serif font-medium tracking-tight">Inventory</h1>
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

      {/* Batches section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
          <h2 className="text-2xl font-serif font-medium tracking-tight">Print Batches</h2>
          <Link href="/inventory/batches/new">
            <Button className="bg-primary hover:bg-primary/90 w-full sm:w-auto">New Batch</Button>
          </Link>
        </div>

        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Batch Code</TableHead>
                  <TableHead>Book Title</TableHead>
                  <TableHead>Printing Date</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Cost/Unit</TableHead>
                  <TableHead>Total Cost</TableHead>
                  <TableHead>Printer</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {batches.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                      No print batches yet
                    </TableCell>
                  </TableRow>
                ) : (
                  batches.map((batch) => (
                    <TableRow key={batch.id}>
                      <TableCell className="font-medium">{batch.batchCode}</TableCell>
                      <TableCell>{batch.bookTitle}</TableCell>
                      <TableCell>{format(batch.printingDate, "MMM d, yyyy")}</TableCell>
                      <TableCell>{batch.quantityPrinted}</TableCell>
                      <TableCell>{Number(batch.costPerUnit).toFixed(2)}</TableCell>
                      <TableCell>{Number(batch.totalCost).toFixed(2)}</TableCell>
                      <TableCell>{batch.printerName}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
