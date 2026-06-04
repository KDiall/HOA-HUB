import { prisma } from "./prisma"

export const notDeleted = { deletedAt: null }

export async function softDelete(model: string, id: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (prisma as any)[model].update({
    where: { id },
    data: { deletedAt: new Date() },
  })
}
