import { getTasks } from "./actions"
import { requireRole } from "@/lib/auth-utils"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { format } from "date-fns"

export default async function TeamPage() {
  const session = await requireRole(["SUPER_ADMIN", "SALES_OFFICER", "OUTREACH_OFFICER", "FINANCE_OFFICER"])
  
  const tasks = await getTasks()
  
  const tasksByStatus = {
    TODO: tasks.filter(t => t.status === "TODO"),
    IN_PROGRESS: tasks.filter(t => t.status === "IN_PROGRESS"),
    DONE: tasks.filter(t => t.status === "DONE"),
  }
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <h1 className="text-3xl font-serif font-medium tracking-tight">Team Tasks</h1>
        {session.user.role === "SUPER_ADMIN" && (
          <Link href="/team/tasks/new">
            <Button className="bg-primary hover:bg-primary/90 w-full sm:w-auto">New Task</Button>
          </Link>
        )}
      </div>
      
      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(["TODO", "IN_PROGRESS", "DONE"] as const).map((status) => (
          <div key={status} className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-700">
                {status.replace("_", " ")}
              </h3>
              <Badge variant="outline">{tasksByStatus[status].length}</Badge>
            </div>
            
            <div className="space-y-3">
              {tasksByStatus[status].map((task) => (
                <Card key={task.id}>
                  <CardContent className="p-4">
                    <h4 className="font-medium">{task.title}</h4>
                    {task.description && (
                      <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                        {task.description}
                      </p>
                    )}
                    <div className="mt-3 text-xs text-gray-400">
                      {task.assignee ? (
                        <span>Assigned to: {task.assignee.name || task.assignee.email}</span>
                      ) : (
                        <span>Unassigned</span>
                      )}
                    </div>
                    {task.deadline && (
                      <div className="mt-1 text-xs text-orange-500">
                        Due: {format(task.deadline, "MMM d, yyyy")}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
              
              {tasksByStatus[status].length === 0 && (
                <div className="text-center py-8 text-gray-400 text-sm">
                  No tasks
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
