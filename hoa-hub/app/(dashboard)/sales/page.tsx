import { getSales } from "./actions"
import { requireRole } from "@/lib/auth-utils"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import SalesList from "./sales-list"

export default async function SalesPage() {
  const session = await requireRole(["SUPER_ADMIN", "SALES_OFFICER", "FINANCE_OFFICER"])

  const sales = (await getSales()).map((s) => ({
    ...s,
    unitPrice: s.unitPrice.toString(),
    discount: s.discount.toString(),
    totalAmount: s.totalAmount.toString(),
    saleDate: s.saleDate.toISOString(),
  }))

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <h1 className="text-3xl font-serif font-medium tracking-tight">Sales</h1>
        {session.user.role !== "FINANCE_OFFICER" && (
          <Link href="/sales/new">
            <Button className="bg-primary hover:bg-primary/90 w-full sm:w-auto">New Sale</Button>
          </Link>
        )}
      </div>

      <SalesList sales={sales} />
    </div>
  )
}
