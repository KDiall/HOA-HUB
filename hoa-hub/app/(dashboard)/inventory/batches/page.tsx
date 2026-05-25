import { getPrintBatches } from "../actions"
import { requireRole } from "@/lib/auth-utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import Link from "next/link"
import { format } from "date-fns"

export default async function BatchesPage() {
  await requireRole(["SUPER_ADMIN", "SALES_OFFICER", "FINANCE_OFFICER"])
  
  const batches = await getPrintBatches()
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-serif font-medium tracking-tight">Print Batches</h1>
        <Link href="/inventory/batches/new">
          <Button className="bg-primary hover:bg-primary/90">New Batch</Button>
        </Link>
      </div>
      
      <Card>
        <CardContent className="p-0">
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
                batches.map((batch: any) => (
                  <TableRow key={batch.id}>
                    <TableCell className="font-medium">{batch.batchCode}</TableCell>
                    <TableCell>{batch.bookTitle}</TableCell>
                    <TableCell>{format(batch.printingDate, "MMM d, yyyy")}</TableCell>
                    <TableCell>{batch.quantityPrinted}</TableCell>
                    <TableCell>${Number(batch.costPerUnit).toFixed(2)}</TableCell>
                    <TableCell>${Number(batch.totalCost).toFixed(2)}</TableCell>
                    <TableCell>{batch.printerName}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
