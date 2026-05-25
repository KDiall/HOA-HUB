export function computeBatchTotalCost(costPerUnit: number, quantityPrinted: number): number {
  return parseFloat((costPerUnit * quantityPrinted).toFixed(2))
}

export function computeSaleTotal(unitPrice: number, qty: number, discount: number): number {
  const gross = unitPrice * qty
  const net = gross - discount
  return parseFloat(Math.max(0, net).toFixed(2))
}
