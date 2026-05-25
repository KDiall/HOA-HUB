import { requireRole } from "@/lib/auth-utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { FileText, TrendingUp, DollarSign, ShoppingCart } from "lucide-react"

export default async function ReportsPage() {
  await requireRole(["SUPER_ADMIN", "FINANCE_OFFICER"])
  
  const reports = [
    {
      title: "Profit & Loss",
      description: "Revenue vs Expenses over time",
      icon: TrendingUp,
      href: "/reports/profit-loss",
      color: "text-green-600",
    },
    {
      title: "Sales Report",
      description: "Sales by date, officer, and school",
      icon: ShoppingCart,
      href: "/reports/sales",
      color: "text-blue-600",
    },
    {
      title: "Expense Report",
      description: "Expenses by category and date",
      icon: DollarSign,
      href: "/reports/expenses",
      color: "text-red-600",
    },
    {
      title: "Revenue Report",
      description: "Revenue breakdown by source",
      icon: FileText,
      href: "/reports/revenue",
      color: "text-purple-600",
    },
  ]
  
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-serif font-medium tracking-tight">Reports & Analytics</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reports.map((report) => {
          const Icon = report.icon
          return (
            <Card key={report.title} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-lg bg-gray-50 ${report.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">{report.title}</h3>
                    <p className="text-sm text-gray-500 mt-1">{report.description}</p>
                    <Link href={report.href} className="mt-4 inline-block">
                      <Button variant="outline" size="sm">View Report</Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
