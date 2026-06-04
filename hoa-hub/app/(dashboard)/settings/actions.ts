"use server"

import { prisma } from "@/lib/prisma"
import { getCurrentUser } from "@/lib/kinde"
import { hashPassword, verifyPassword } from "@/lib/password"
import { revalidatePath } from "next/cache"
import { z } from "zod"

type ActionResult = { error: string } | { success: true }

const UpdateProfileSchema = z.object({
  name: z.string().optional(),
})

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6),
})

export async function updateProfile(
  prevState: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  try {
    const user = await getCurrentUser()
    if (!user) return { error: "Not authenticated" }

    const data = UpdateProfileSchema.parse(Object.fromEntries(formData))

    await prisma.user.update({
      where: { id: user.id },
      data: { name: data.name || null },
    })

    revalidatePath("/settings", "layout")
    return { success: true }
  } catch (err) {
    if (err instanceof z.ZodError) {
      return { error: err.errors[0]?.message || "Invalid input" }
    }
    return { error: err instanceof Error ? err.message : "Something went wrong" }
  }
}

export async function changePassword(
  prevState: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  try {
    const user = await getCurrentUser()
    if (!user) return { error: "Not authenticated" }

    const raw = Object.fromEntries(formData)
    const data = ChangePasswordSchema.parse(raw)

    if (!user.passwordHash) {
      return { error: "No password set for this account" }
    }

    const valid = await verifyPassword(data.currentPassword, user.passwordHash)
    if (!valid) {
      return { error: "Current password is incorrect" }
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(data.newPassword) },
    })

    revalidatePath("/settings", "layout")
    return { success: true }
  } catch (err) {
    if (err instanceof z.ZodError) {
      return { error: err.errors[0]?.message || "Invalid input" }
    }
    return { error: err instanceof Error ? err.message : "Something went wrong" }
  }
}
