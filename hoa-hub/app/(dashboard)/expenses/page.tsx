import { getExpenses, approveExpense } from "./actions"
import { requireRole } from "@/lib/auth-utils"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { format } from "date-fns"

export default async function ExpensesPage() {
  const session = await requireRole(["SUPER_ADMIN", "FINANCE_OFFICER"])
  
  const expenses = await getExpenses()
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case "APPROVED": return "bg-green-100 text-green-800"
      case "PENDING": return "bg-yellow-100 text-yellow-800"
      case "REJECTED": return "bg-red-100 text-red-800"
      default: return "bg-gray-100 text-gray-800"
    }
  }
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <h1 className="text-3xl font-serif font-medium tracking-tight">Expenses</h1>
        <Link href="/expenses/new">
          <Button className="bg-primary hover:bg-primary/90 w-full sm:w-auto">Add Expense</Button>
        </Link>
      </div>
      
      <div className="space-y-4">
        {expenses.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-gray-500">
              <p>No expenses recorded yet</p>
            </CardContent>
          </Card>
        ) : (
          expenses.map((expense) => (
            <Card key={expense.id}>
              <CardContent className="p-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{expense.expenseCode}</span>
                      <Badge className={getStatusColor(expense.status)}>
                        {expense.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      {expense.category.replace("_", " ")} • {format(expense.expenseDate, "MMM d, yyyy")}
                    </p>
                    {expense.vendor && (
                      <p className="text-xs text-gray-400">Vendor: {expense.vendor}</p>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-semibold text-lg">{Number(expense.amount).toFixed(2)}</p>
                      <p className="text-xs text-gray-500">
                        by {expense.submittedBy?.name || expense.submittedBy?.email}
                      </p>
                    </div>
                    
                    {expense.status === "PENDING" && session.user.role !== "SALES_OFFICER" && (
                      <form action={async () => {
                        "use server"
                        await approveExpense(expense.id)
                      }}>
                        <Button type="submit" variant="outline" size="sm">Approve</Button>
                      </form>
                    )}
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

