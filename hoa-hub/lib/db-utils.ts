import { prisma } from "./prisma"

export const notDeleted = { deletedAt: null }

export async function softDelete(model: string, id: string) {
  return (prisma as any)[model].update({
    where: { id },
    data: { deletedAt: new Date() },
  })
}
