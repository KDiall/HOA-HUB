"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Download, Printer, Share2 } from "lucide-react"

interface ReceiptData {
  id: string
  receiptNumber: string
  saleId: string
  generatedAt: string
  pdfUrl?: string | null
}

export default function ReceiptPage() {
  const params = useParams()
  const saleId = params.id as string
  const [, setReceipt] = useState<ReceiptData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/receipts/${saleId}`)
      .then(res => res.json())
      .then(data => {
        setReceipt(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [saleId])

  if (loading) return <div>Loading...</div>

  const pdfUrl = `/api/receipts/${saleId}`
  const downloadUrl = `/api/receipts/${saleId}?dl=1`

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/sales">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Sales
          </Button>
        </Link>
        <h1 className="text-3xl font-serif font-medium tracking-tight">Receipt</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Receipt Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Link href={downloadUrl}>
              <Button variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Download PDF
              </Button>
            </Link>
            
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="w-4 h-4 mr-2" />
              Print
            </Button>
            
            <Button 
              variant="outline" 
              onClick={async () => {
                const res = await fetch(`/api/receipts/${saleId}`)
                if (!res.ok) return
                const text = `HOA Wellness Receipt\n\nCheck your receipt at ${window.location.href}`
                const url = `https://wa.me/?text=${encodeURIComponent(text)}`
                window.open(url, "_blank")
              }}
            >
              <Share2 className="w-4 h-4 mr-2" />
              Share via WhatsApp
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* PDF Preview */}
      <Card>
        <CardContent className="p-0">
          <iframe 
            src={pdfUrl} 
            className="w-full h-[800px] border-0"
            title="Receipt Preview"
          />
        </CardContent>
      </Card>
    </div>
  )
}
