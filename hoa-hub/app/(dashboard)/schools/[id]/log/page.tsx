"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { logOutreachActivity } from "../../actions"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

interface LogActivityPageProps {
  params: { id: string }
}

export default function LogActivityPage({ params }: LogActivityPageProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const formData = new FormData(e.currentTarget)
    const activity = formData.get("activity") as string
    const followUpDate = formData.get("followUpDate") as string

    try {
      await logOutreachActivity(
        params.id,
        activity,
        followUpDate || undefined
      )
      router.push(`/schools/${params.id}`)
    } catch (err: any) {
      setError(err.message || "Failed to log activity")
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/schools/${params.id}`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </Link>
        <h1 className="text-3xl font-serif font-medium tracking-tight">Log Outreach Activity</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Activity Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="activity">Activity *</Label>
              <Textarea 
                id="activity" 
                name="activity" 
                rows={4} 
                placeholder="Describe the outreach activity (e.g., 'Called principal, discussed bulk order for 50 books')"
                required 
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="followUpDate">Follow-up Date</Label>
              <Input id="followUpDate" name="followUpDate" type="date" />
              <p className="text-xs text-gray-500">Optional - set a reminder for follow-up</p>
            </div>

            <div className="flex gap-4">
              <Button type="submit" disabled={loading} className="bg-primary hover:bg-primary/90">
                {loading ? "Saving..." : "Log Activity"}
              </Button>
              <Link href={`/schools/${params.id}`}>
                <Button type="button" variant="outline">Cancel</Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
