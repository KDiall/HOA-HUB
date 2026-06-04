"use client"

import { useActionState } from "react"
import { changePassword } from "./actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function PasswordForm() {
  const [state, action, isPending] = useActionState(changePassword, undefined)

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="currentPassword">Current Password</Label>
        <Input id="currentPassword" name="currentPassword" type="password" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="newPassword">New Password</Label>
        <Input id="newPassword" name="newPassword" type="password" required minLength={6} />
      </div>

      {state && "success" in state && (
        <p className="text-sm text-green-600">Password updated</p>
      )}
      {state && "error" in state && (
        <p className="text-sm text-red-500">{state.error}</p>
      )}

      <Button type="submit" disabled={isPending} className="bg-primary hover:bg-primary/90">
        {isPending ? "Updating..." : "Update Password"}
      </Button>
    </form>
  )
}
