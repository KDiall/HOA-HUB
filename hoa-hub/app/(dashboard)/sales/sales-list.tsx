"use client"

import { useState, useMemo } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { format } from "date-fns"
import { MoreHorizontal, ChevronDown, ChevronUp, Search, SlidersHorizontal, X } from "lucide-react"

interface Sale {
  id: string
  saleCode: string
  customerName: string
  phoneNumber: string | null
  organization: string | null
  category: string
  quantityPurchased: number
  unitPrice: number | string
  discount: number | string
  totalAmount: number | string
  paymentMethod: string
  paymentStatus: string
  deliveryStatus: string
  notes: string | null
  saleDate: string
  officer: { name: string | null; email: string } | null
  receipt: { receiptNumber: string } | null
}

const statusColors: Record<string, string> = {
  PAID: "bg-green-100 text-green-800",
  PENDING: "bg-orange-100 text-orange-800",
  PARTIAL: "bg-blue-100 text-blue-800",
  CANCELLED: "bg-red-100 text-red-800",
}

const categories = [
  { value: "INDIVIDUAL", label: "Individual" },
  { value: "SCHOOL_BULK", label: "School Bulk" },
  { value: "NGO_PURCHASE", label: "NGO Purchase" },
  { value: "EVENT_SALE", label: "Event Sale" },
  { value: "DONATION_ORDER", label: "Donation Order" },
]

export default function SalesList({ sales: initial }: { sales: Sale[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [showFilters, setShowFilters] = useState(false)
  const [filterCategory, setFilterCategory] = useState("")
  const [filterStatus, setFilterStatus] = useState("")

  const sales = useMemo(() => {
    return initial.filter((s) => {
      const q = search.toLowerCase()
      const matchesSearch =
        !search ||
        s.customerName.toLowerCase().includes(q) ||
        s.saleCode.toLowerCase().includes(q) ||
        (s.phoneNumber && s.phoneNumber.includes(q))

      const matchesCategory = !filterCategory || s.category === filterCategory
      const matchesStatus = !filterStatus || s.paymentStatus === filterStatus

      return matchesSearch && matchesCategory && matchesStatus
    })
  }, [initial, search, filterCategory, filterStatus])

  const clearFilters = () => {
    setSearch("")
    setFilterCategory("")
    setFilterStatus("")
    setShowFilters(false)
  }

  const hasActiveFilters = search || filterCategory || filterStatus

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, sale code, or phone..."
            className="pl-9"
          />
        </div>
        <Button
          variant="outline"
          onClick={() => setShowFilters(!showFilters)}
          className={showFilters || hasActiveFilters ? "bg-secondary" : ""}
        >
          <SlidersHorizontal className="w-4 h-4 mr-2" />
          Filter
          {hasActiveFilters && <span className="ml-1 w-2 h-2 rounded-full bg-primary" />}
        </Button>
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <X className="w-4 h-4 mr-1" />
            Clear
          </Button>
        )}
      </div>

      {showFilters && (
        <Card>
          <CardContent className="p-4">
            <div className="flex gap-4 flex-wrap">
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="border rounded px-3 py-2 text-sm"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="border rounded px-3 py-2 text-sm"
              >
                <option value="">All Payment Status</option>
                <option value="PAID">Paid</option>
                <option value="PENDING">Pending</option>
                <option value="PARTIAL">Partial</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
          </CardContent>
        </Card>
      )}

      {sales.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            <p>{hasActiveFilters ? "No sales match your search" : "No sales recorded yet"}</p>
          </CardContent>
        </Card>
      ) : (
        sales.map((sale) => {
          const isExpanded = expandedId === sale.id

          return (
            <Card key={sale.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{sale.saleCode}</span>
                      <Badge className={statusColors[sale.paymentStatus] || ""}>
                        {sale.paymentStatus}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {sale.category.replace("_", " ")}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {sale.customerName} • {format(sale.saleDate, "MMM d, yyyy")}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="font-semibold">{Number(sale.totalAmount).toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground">{sale.quantityPurchased} unit{sale.quantityPurchased !== 1 ? "s" : ""}</p>
                    </div>

                    <button
                      onClick={() => setExpandedId(isExpanded ? null : sale.id)}
                      className="p-1.5 rounded-lg hover:bg-secondary transition-colors"
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5 text-muted-foreground" />
                      ) : (
                        <MoreHorizontal className="w-5 h-5 text-muted-foreground" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 pt-4 border-t space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Phone</p>
                        <p>{sale.phoneNumber || "—"}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Organization</p>
                        <p>{sale.organization || "—"}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Unit Price</p>
                        <p>{Number(sale.unitPrice).toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Discount</p>
                        <p>{Number(sale.discount).toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Payment Method</p>
                        <p>{sale.paymentMethod.replace("_", " ")}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Delivery Status</p>
                        <p>{sale.deliveryStatus}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Sold by</p>
                        <p>{sale.officer?.name || sale.officer?.email || "—"}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Receipt</p>
                        <p>{sale.receipt?.receiptNumber || "—"}</p>
                      </div>
                    </div>

                    {sale.notes && (
                      <div className="p-3 bg-secondary/30 rounded-lg text-sm">
                        <p className="text-muted-foreground text-xs">Notes</p>
                        <p className="mt-0.5">{sale.notes}</p>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Link href={`/sales/${sale.id}/receipt`}>
                        <Button variant="outline" size="sm">View Receipt</Button>
                      </Link>
                      <Link href={`/sales/${sale.id}`}>
                        <Button variant="outline" size="sm">Full Details</Button>
                      </Link>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })
      )}
    </div>
  )
}
