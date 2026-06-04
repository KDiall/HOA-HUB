import { PrismaClient } from "@prisma/client"

const MODEL_MAP: Record<string, string> = {
  "SALE": "sale",
  "HB-REC": "receipt",
  "EXP": "expense",
  "REV": "revenue",
  "BATCH": "printBatch",
}

export async function generateCode(
  prefix: string,
  tx: Omit<PrismaClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends">
): Promise<string> {
  const year = new Date().getFullYear()
  const model = MODEL_MAP[prefix]
  const startOfYear = new Date(`${year}-01-01T00:00:00.000Z`)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const count = await (tx as any)[model].count({
    where: { createdAt: { gte: startOfYear } },
  })
  const seq = String(count + 1).padStart(3, "0")
  return `${prefix}-${year}-${seq}`
}
