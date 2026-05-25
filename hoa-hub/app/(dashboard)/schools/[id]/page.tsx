import { getSchool } from "../actions"
import { requireRole } from "@/lib/auth-utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { format } from "date-fns"
import { ArrowLeft, Phone, Mail, Users, MapPin } from "lucide-react"

interface SchoolDetailPageProps {
  params: { id: string }
}

export default async function SchoolDetailPage({ params }: SchoolDetailPageProps) {
  await requireRole(["SUPER_ADMIN", "OUTREACH_OFFICER", "SALES_OFFICER", "FINANCE_OFFICER"])
  
  const school = await getSchool(params.id)
  
  if (!school) {
    return <div>School not found</div>
  }
  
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
      <div className="flex items-center gap-4">
        <Link href="/schools">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </Link>
        <h1 className="text-3xl font-serif font-medium tracking-tight">{school.name}</h1>
      </div>

      {/* School Info Card */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle>School Information</CardTitle>
            </div>
            <Badge className={getPipelineColor(school.pipelineStatus)}>
              {school.pipelineStatus.replace("_", " ")}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {school.address && (
              <div className="flex items-start gap-2">
                <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="font-medium">Address</p>
                  <p className="text-sm text-gray-500">{school.address}</p>
                </div>
              </div>
            )}
            
            {school.contactPerson && (
              <div className="flex items-start gap-2">
                <Users className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="font-medium">Contact Person</p>
                  <p className="text-sm text-gray-500">{school.contactPerson}</p>
                </div>
              </div>
            )}
            
            {school.phoneNumber && (
              <div className="flex items-start gap-2">
                <Phone className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="font-medium">Phone</p>
                  <p className="text-sm text-gray-500">{school.phoneNumber}</p>
                </div>
              </div>
            )}
            
            {school.email && (
              <div className="flex items-start gap-2">
                <Mail className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="font-medium">Email</p>
                  <p className="text-sm text-gray-500">{school.email}</p>
                </div>
              </div>
            )}
          </div>
          
          <div className="mt-4 flex gap-4">
            <p className="text-sm">
              <span className="font-medium">Type:</span> {school.schoolType} School
            </p>
            {school.studentPopulation && (
              <p className="text-sm">
                <span className="font-medium">Students:</span> {school.studentPopulation}
              </p>
            )}
          </div>
          
          {school.notes && (
            <div className="mt-4 p-3 bg-gray-50 rounded">
              <p className="text-sm font-medium">Notes</p>
              <p className="text-sm text-gray-500">{school.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Outreach Log */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Outreach Log</CardTitle>
            <Link href={`/schools/${school.id}/log`}>
              <Button size="sm">Log Activity</Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {school.outreachLogs.length === 0 ? (
            <p className="text-center text-gray-500 py-4">No outreach activities logged yet</p>
          ) : (
            <div className="space-y-4">
              {school.outreachLogs.map((log: any) => (
                <div key={log.id} className="p-3 border rounded-lg">
                  <p className="text-sm">{log.activity}</p>
                  <div className="flex justify-between mt-2 text-xs text-gray-500">
                    <span>{format(log.loggedAt, "MMM d, yyyy")}</span>
                    {log.followUpDate && (
                      <span className="text-orange-500">
                        Follow-up: {format(log.followUpDate, "MMM d, yyyy")}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sales History */}
      <Card>
        <CardHeader>
          <CardTitle>Sales History</CardTitle>
        </CardHeader>
        <CardContent>
          {school.sales.length === 0 ? (
            <p className="text-center text-gray-500 py-4">No sales to this school yet</p>
          ) : (
            <div className="space-y-3">
              {school.sales.map((sale: any) => (
                <div key={sale.id} className="flex justify-between items-center p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">{sale.saleCode}</p>
                    <p className="text-sm text-gray-500">
                      {format(sale.saleDate, "MMM d, yyyy")} • {sale.quantityPurchased} units
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">${Number(sale.totalAmount).toFixed(2)}</p>
                    <p className="text-xs text-gray-500">{sale.paymentStatus}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
