"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createExpense } from "../actions"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

const categories = [
  { value: "TRANSPORT", label: "Transport" },
  { value: "PRINTING", label: "Printing" },
  { value: "PACKAGING", label: "Packaging" },
  { value: "MARKETING", label: "Marketing" },
  { value: "INTERNET_DATA", label: "Internet Data" },
  { value: "FEEDING", label: "Feeding" },
  { value: "EVENT_COSTS", label: "Event Costs" },
  { value: "TEAM_STIPENDS", label: "Team Stipends" },
  { value: "MISCELLANEOUS", label: "Miscellaneous" },
]

const paymentMethods = [
  { value: "CASH", label: "Cash" },
  { value: "MOBILE_MONEY", label: "Mobile Money" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "OTHER", label: "Other" },
]

export default function NewExpensePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const formData = new FormData(e.currentTarget)
    const data = {
      category: formData.get("category") as string,
      amount: Number(formData.get("amount")),
      vendor: formData.get("vendor") as string,
      expenseDate: new Date(formData.get("expenseDate") as string).toISOString(),
      description: formData.get("description") as string,
      receiptUrl: formData.get("receiptUrl") as string,
    }

    try {
      await createExpense(data)
      router.push("/expenses")
    } catch (err: any) {
      setError(err.message || "Failed to create expense")
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/expenses">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </Link>
        <h1 className="text-3xl font-serif font-medium tracking-tight">New Expense</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Expense Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Select name="category" required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Amount ($) *</Label>
                <Input id="amount" name="amount" type="number" step="0.01" min="0" required />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="vendor">Vendor</Label>
                <Input id="vendor" name="vendor" placeholder="Who was paid?" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="expenseDate">Date *</Label>
                <Input id="expenseDate" name="expenseDate" type="date" required />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" name="description" rows={3} placeholder="What was this expense for?" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="receiptUrl">Receipt URL</Label>
              <Input id="receiptUrl" name="receiptUrl" placeholder="Link to receipt image (optional)" />
            </div>

            <div className="flex gap-4">
              <Button type="submit" disabled={loading} className="bg-primary hover:bg-primary/90">
                {loading ? "Creating..." : "Create Expense"}
              </Button>
              <Link href="/expenses">
                <Button type="button" variant="outline">Cancel</Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
