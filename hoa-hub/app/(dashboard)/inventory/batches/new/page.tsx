"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createPrintBatch } from "../../actions"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

export default function NewBatchPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [costPerUnit, setCostPerUnit] = useState("")
  const [quantity, setQuantity] = useState("")

  const totalCost = (Number(costPerUnit) * Number(quantity)).toFixed(2)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const formData = new FormData(e.currentTarget)
    const data = {
      bookTitle: formData.get("bookTitle") as string,
      printingDate: new Date(formData.get("printingDate") as string).toISOString(),
      printerName: formData.get("printerName") as string,
      quantityPrinted: Number(formData.get("quantityPrinted")),
      costPerUnit: Number(formData.get("costPerUnit")),
      deliveryDate: formData.get("deliveryDate") 
        ? new Date(formData.get("deliveryDate") as string).toISOString()
        : undefined,
      notes: formData.get("notes") as string,
    }

    try {
      await createPrintBatch(data)
      router.push("/inventory/batches")
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create batch")
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/inventory/batches">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </Link>
        <h1 className="text-3xl font-serif font-medium tracking-tight">New Print Batch</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Batch Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="bookTitle">Book Title *</Label>
              <Input id="bookTitle" name="bookTitle" defaultValue="Her-Berty" required />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="printingDate">Printing Date *</Label>
                <Input id="printingDate" name="printingDate" type="date" required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="deliveryDate">Delivery Date</Label>
                <Input id="deliveryDate" name="deliveryDate" type="date" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="printerName">Printer Name *</Label>
              <Input id="printerName" name="printerName" required />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="quantityPrinted">Quantity Printed *</Label>
                <Input
                  id="quantityPrinted"
                  name="quantityPrinted"
                  type="number"
                  min="1"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="costPerUnit">Cost Per Unit *</Label>
                <Input
                  id="costPerUnit"
                  name="costPerUnit"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={costPerUnit}
                  onChange={(e) => setCostPerUnit(e.target.value)}
                />
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-lg">
              <Label className="text-gray-500">Total Cost</Label>
              <p className="text-2xl font-serif font-medium tracking-tight">{totalCost}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" name="notes" rows={3} />
            </div>

            <div className="flex gap-4">
              <Button type="submit" disabled={loading} className="bg-primary hover:bg-primary/90">
                {loading ? "Creating..." : "Create Batch"}
              </Button>
              <Link href="/inventory/batches">
                <Button type="button" variant="outline">Cancel</Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
