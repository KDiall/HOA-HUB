import { getAllUsers, createUser, toggleUserStatus, updateUserRole } from "./actions"
import { requireRole } from "@/lib/auth-utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { format } from "date-fns"

const roles = [
  { value: "SUPER_ADMIN", label: "Super Admin" },
  { value: "SALES_OFFICER", label: "Sales Officer" },
  { value: "OUTREACH_OFFICER", label: "Outreach Officer" },
  { value: "FINANCE_OFFICER", label: "Finance Officer" },
]

export default async function SettingsPage() {
  await requireRole(["SUPER_ADMIN"])
  
  const users = await getAllUsers()
  
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-serif font-medium tracking-tight">Settings - User Management</h1>
      
      {/* Add New User */}
      <Card>
        <CardHeader>
          <CardTitle>Add New User</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={async (formData: FormData) => {
            "use server"
            await createUser({
              email: formData.get("email") as string,
              name: formData.get("name") as string,
              role: formData.get("role") as string,
            })
          }} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input id="email" name="email" type="email" required />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="role">Role *</Label>
              <Select name="role" required>
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.value} value={role.value}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <Button type="submit" className="bg-primary hover:bg-primary/90">
              Add User
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Users List */}
      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user: any) => (
                <TableRow key={user.id}>
                  <TableCell>{user.name || "-"}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <form action={async () => {
                      "use server"
                      // This is a simplified version - in real app use a proper form with select
                    }}>
                      <Badge>{user.role.replace("_", " ")}</Badge>
                    </form>
                  </TableCell>
                  <TableCell>
                    <Badge className={user.isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                      {user.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>{format(user.createdAt, "MMM d, yyyy")}</TableCell>
                  <TableCell>
                    <form action={async () => {
                      "use server"
                      await toggleUserStatus(user.id, !user.isActive)
                    }}>
                      <Button type="submit" variant="outline" size="sm">
                        {user.isActive ? "Deactivate" : "Activate"}
                      </Button>
                    </form>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
