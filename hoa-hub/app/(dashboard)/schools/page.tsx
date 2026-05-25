import { getSchools } from "./actions"
import { requireRole } from "@/lib/auth-utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"

export default async function SchoolsPage() {
  const session = await requireRole(["SUPER_ADMIN", "OUTREACH_OFFICER", "SALES_OFFICER", "FINANCE_OFFICER"])
  
  const schools = await getSchools()
  
  const getPipelineColor = (status: string) => {
    const colors: Record<string, string> = {
      NEW_LEAD: "bg-gray-100 text-gray-800",
      CONTACTED: "bg-blue-100 text-blue-800",
      INTERESTED: "bg-yellow-100 text-yellow-800",
      NEGOTIATING: "bg-orange-100 text-orange-800",
      CONFIRMED: "bg-green-100 text-green-800",
      CLOSED: "bg-slate-100 text-slate-800",
    }
    return colors[status] || "bg-gray-100 text-gray-800"
  }
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-serif font-medium tracking-tight">Schools & Outreach</h1>
        {session.user.role !== "SALES_OFFICER" && session.user.role !== "FINANCE_OFFICER" && (
          <Link href="/schools/new">
            <Button className="bg-primary hover:bg-primary/90">Add School</Button>
          </Link>
        )}
      </div>
      
      <div className="grid gap-4">
        {schools.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-gray-500">
              <p>No schools in the database yet</p>
            </CardContent>
          </Card>
        ) : (
          schools.map((school) => (
            <Card key={school.id}>
              <CardContent className="p-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{school.name}</span>
                      <Badge className={getPipelineColor(school.pipelineStatus)}>
                        {school.pipelineStatus.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      {school.schoolType} School
                      {school.studentPopulation && ` • ${school.studentPopulation} students`}
                    </p>
                    {school.contactPerson && (
                      <p className="text-xs text-gray-400">
                        Contact: {school.contactPerson}
                      </p>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Link href={`/schools/${school.id}`}>
                      <Button variant="outline" size="sm">View Details</Button>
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
