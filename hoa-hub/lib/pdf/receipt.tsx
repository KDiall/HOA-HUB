import { Document, Page, Text, View, Image, StyleSheet } from "@react-pdf/renderer"
import { renderToBuffer } from "@react-pdf/renderer"

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: "Helvetica", backgroundColor: "#FFFFFF" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 24 },
  logoContainer: { flexDirection: "row", alignItems: "center", gap: 12 },
  logoImage: { width: 40, height: 40, borderRadius: 8 },
  titleContainer: {},
  title: { fontSize: 20, fontWeight: "bold", color: "#B8576B" },
  subtitle: { fontSize: 12, color: "#666" },
  label: { fontSize: 10, color: "#888888", marginBottom: 2 },
  value: { fontSize: 12, color: "#1A1A1A", marginBottom: 8 },
  section: { marginBottom: 16 },
  table: { border: "1pt solid #E5E7EB", borderRadius: 4, marginTop: 16 },
  tableRow: { flexDirection: "row", borderBottom: "1pt solid #E5E7EB", padding: 8 },
  tableHeader: { backgroundColor: "#F3F4F6", fontWeight: "bold" },
  tableCell: { flex: 1 },
  total: { fontSize: 14, fontWeight: "bold", color: "#B8576B", marginTop: 16 },
  footer: { marginTop: 40, paddingTop: 20, borderTop: "1pt solid #E5E7EB" },
  footerText: { fontSize: 10, color: "#666", textAlign: "center" },
})

interface ReceiptWithRelations {
  receiptNumber: string
  generatedAt: Date
  sale: {
    saleCode: string
    customerName: string
    phoneNumber: string | null
    quantityPurchased: number
    unitPrice: number
    discount: number
    totalAmount: number
    paymentMethod: string
    paymentStatus: string
    officer: { name: string | null; email: string | null }
  }
}

export async function renderReceiptPDF(receipt: ReceiptWithRelations): Promise<Buffer> {
  const fs = await import("fs/promises")
  const path = await import("path")
  const logoPath = path.join(process.cwd(), "public", "logo.jpeg")
  const logoBuffer = await fs.readFile(logoPath)
  const logoBase64 = logoBuffer.toString("base64")
  const logoSrc = `data:image/jpeg;base64,${logoBase64}`

  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Image src={logoSrc} style={styles.logoImage} />
            <View style={styles.titleContainer}>
              <Text style={styles.title}>HOA Wellness</Text>
              <Text style={styles.subtitle}>Her-Berty Book Sales</Text>
            </View>
          </View>
          <View>
            <Text style={styles.label}>Receipt #</Text>
            <Text style={styles.value}>{receipt.receiptNumber}</Text>
          </View>
        </View>

        {/* Receipt Info */}
        <View style={styles.section}>
          <Text style={styles.label}>Date Issued</Text>
          <Text style={styles.value}>{new Date(receipt.generatedAt).toLocaleDateString()}</Text>
        </View>

        {/* Customer Info */}
        <View style={styles.section}>
          <Text style={styles.label}>Customer</Text>
          <Text style={styles.value}>{receipt.sale.customerName}</Text>
          {receipt.sale.phoneNumber && (
            <>
              <Text style={styles.label}>Phone</Text>
              <Text style={styles.value}>{receipt.sale.phoneNumber}</Text>
            </>
          )}
        </View>

        {/* Sales Officer */}
        <View style={styles.section}>
          <Text style={styles.label}>Sales Officer</Text>
          <Text style={styles.value}>{receipt.sale.officer.name || receipt.sale.officer.email}</Text>
        </View>

        {/* Line Items Table */}
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={styles.tableCell}>Item</Text>
            <Text style={styles.tableCell}>Qty</Text>
            <Text style={styles.tableCell}>Unit Price</Text>
            <Text style={styles.tableCell}>Amount</Text>
          </View>
          <View style={styles.tableRow}>
            <Text style={styles.tableCell}>Her-Berty Book</Text>
            <Text style={styles.tableCell}>{receipt.sale.quantityPurchased}</Text>
            <Text style={styles.tableCell}>{Number(receipt.sale.unitPrice).toFixed(2)}</Text>
            <Text style={styles.tableCell}>
              {(Number(receipt.sale.unitPrice) * receipt.sale.quantityPurchased).toFixed(2)}
            </Text>
          </View>
        </View>

        {/* Discount */}
        {Number(receipt.sale.discount) > 0 && (
          <View style={styles.section}>
            <Text style={styles.label}>Discount</Text>
            <Text style={styles.value}>-{Number(receipt.sale.discount).toFixed(2)}</Text>
          </View>
        )}

        {/* Total */}
        <Text style={styles.total}>
          Total: {Number(receipt.sale.totalAmount).toFixed(2)}
        </Text>

        {/* Payment Info */}
        <View style={styles.section}>
          <Text style={styles.label}>Payment Method</Text>
          <Text style={styles.value}>{receipt.sale.paymentMethod.replace("_", " ")}</Text>
          <Text style={styles.label}>Payment Status</Text>
          <Text style={styles.value}>{receipt.sale.paymentStatus}</Text>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Thank you for supporting HOA Wellness
          </Text>
          <Text style={styles.footerText}>
            Contact: info@hoawellness.org
          </Text>
        </View>
      </Page>
    </Document>
  )

  return await renderToBuffer(doc)
}
