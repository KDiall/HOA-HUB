"use client"

import { useActionState } from "react"
import { updateProfile } from "./actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function ProfileForm({ initialName }: { initialName: string }) {
  const [state, action, isPending] = useActionState(updateProfile, undefined)

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Display Name</Label>
        <Input id="name" name="name" defaultValue={initialName} placeholder="Your name" />
      </div>

      {state && "success" in state && (
        <p className="text-sm text-green-600">Profile updated</p>
      )}
      {state && "error" in state && (
        <p className="text-sm text-red-500">{state.error}</p>
      )}

      <Button type="submit" disabled={isPending} className="bg-primary hover:bg-primary/90">
        {isPending ? "Saving..." : "Save Changes"}
      </Button>
    </form>
  )
}
