# HOA Hub — Implementation Plan
**Based on PRD v1.0.0 | Decisions resolved 2026-05-25**

---

## Resolved Open Questions

| # | Question | Decision |
|---|---|---|
| 1 | Logo format | **Deferred** — placeholder text renders in PDFs until PNG/SVG is provided |
| 2 | Base unit price | **DB-driven** — `costPerUnit` × `quantityPrinted` auto-computes `totalCost` via DB trigger; price set per print batch |
| 3 | Soft vs hard delete | **Soft delete** — `deletedAt DateTime?` field on all major models; queries filter `WHERE deletedAt IS NULL` |
| 4 | Multi-language | **English only** |
| 5 | Maximum discount | **No maximum** — unrestricted discount field |
| 6 | Payment reminders | **Automatic** — cron job (Vercel Cron) checks pending payments daily and logs reminder alerts |

---

## Phase Overview

| Phase | Name | Duration | Deliverable |
|---|---|---|---|
| 0 | Foundation | Week 1 | Repo, DB, auth working end-to-end |
| 1 | Core Operations | Weeks 2–3 | Inventory + Sales + Receipts |
| 2 | Finance & CRM | Week 4 | Expenses, Revenue, Schools |
| 3 | Team & Reports | Week 5 | Tasks, Analytics, PDF/CSV exports |
| 4 | Automation & Polish | Week 6 | Cron reminders, activity logs, mobile QA |
| 5 | Deploy & Handoff | Week 7 | Production on Vercel, docs, seed data |

---

## Phase 0 — Foundation (Week 1)

### 0.1 Project Bootstrap

```bash
npx create-next-app@latest hoa-hub --typescript --tailwind --app
cd hoa-hub
npm install prisma @prisma/client @neondatabase/serverless
npm install next-auth@beta @auth/prisma-adapter
npx shadcn@latest init
npx shadcn@latest add button card table input label badge dialog dropdown-menu select textarea
npm install @react-pdf/renderer date-fns nanoid zod
npm install -D @types/node
```

### 0.2 Database Schema (Updated with Decisions)

The schema below incorporates:
- **Soft delete** on `Sale`, `Expense`, `School`, `PrintBatch`, `User`
- **Auto-computed `totalCost`** on `PrintBatch` via a PostgreSQL generated column
- **Auto-computed `totalAmount`** on `Sale` via a PostgreSQL generated column
- **Receipt auto-created** atomically in the same transaction as `Sale`
- **Reminder tracking** on `Sale` via `lastReminderSentAt`

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DATABASE_URL")
}

// ─── ENUMS ───────────────────────────────────────────────────────────────────

enum Role {
  SUPER_ADMIN
  SALES_OFFICER
  OUTREACH_OFFICER
  FINANCE_OFFICER
}

enum PaymentMethod {
  CASH
  MOBILE_MONEY
  BANK_TRANSFER
  OTHER
}

enum PaymentStatus {
  PAID
  PENDING
  PARTIAL
  CANCELLED
}

enum DeliveryStatus {
  PENDING
  DELIVERED
  RETURNED
}

enum SaleCategory {
  INDIVIDUAL
  SCHOOL_BULK
  NGO_PURCHASE
  EVENT_SALE
  DONATION_ORDER
}

enum ExpenseCategory {
  TRANSPORT
  PRINTING
  PACKAGING
  MARKETING
  INTERNET_DATA
  FEEDING
  EVENT_COSTS
  TEAM_STIPENDS
  MISCELLANEOUS
}

enum ExpenseStatus {
  PENDING
  APPROVED
  REJECTED
}

enum RevenueSource {
  BOOK_SALES
  DONATIONS
  SPONSORSHIPS
  GRANTS
  PARTNERSHIPS
  EVENT_REVENUE
}

enum SchoolType {
  PUBLIC
  PRIVATE
}

enum PipelineStatus {
  NEW_LEAD
  CONTACTED
  INTERESTED
  NEGOTIATING
  CONFIRMED
  CLOSED
}

enum TaskStatus {
  TODO
  IN_PROGRESS
  DONE
}

// ─── AUTH ────────────────────────────────────────────────────────────────────

model User {
  id            String    @id @default(cuid())
  name          String?
  email         String    @unique
  emailVerified DateTime?
  image         String?
  role          Role      @default(SALES_OFFICER)
  isActive      Boolean   @default(true)
  deletedAt     DateTime?                         // soft delete
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  accounts      Account[]
  sessions      Session[]
  sales         Sale[]
  expenses      Expense[]
  tasks         Task[]        @relation("TaskAssignee")
  createdTasks  Task[]        @relation("TaskCreator")
  activityLogs  ActivityLog[]

  @@map("users")
}

model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String? @db.Text
  access_token      String? @db.Text
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String? @db.Text
  session_state     String?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
  @@map("accounts")
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("sessions")
}

// ─── OPERATIONS ──────────────────────────────────────────────────────────────

model PrintBatch {
  id               String    @id @default(cuid())
  batchCode        String    @unique   // BATCH-2026-001
  bookTitle        String
  printingDate     DateTime
  printerName      String
  quantityPrinted  Int
  costPerUnit      Decimal   @db.Decimal(10, 2)
  // totalCost is computed: costPerUnit * quantityPrinted
  // Stored (not DB-generated) so Prisma can read it; computed in the
  // createPrintBatch server action before writing.
  totalCost        Decimal   @db.Decimal(10, 2)
  deliveryDate     DateTime?
  notes            String?
  deletedAt        DateTime?            // soft delete
  createdAt        DateTime  @default(now())
  updatedAt        DateTime  @updatedAt

  @@map("print_batches")
}

model Inventory {
  id           String   @id @default(cuid())
  bookTitle    String   @unique
  totalPrinted Int      @default(0)
  totalSold    Int      @default(0)
  reserved     Int      @default(0)
  damaged      Int      @default(0)
  updatedAt    DateTime @updatedAt

  // availableStock = totalPrinted - totalSold - reserved - damaged (app layer)
  @@map("inventory")
}

model Sale {
  id                 String         @id @default(cuid())
  saleCode           String         @unique   // SALE-2026-001
  customerName       String
  phoneNumber        String?
  schoolId           String?
  organization       String?
  category           SaleCategory
  quantityPurchased  Int
  unitPrice          Decimal        @db.Decimal(10, 2)
  discount           Decimal        @default(0) @db.Decimal(10, 2)
  // totalAmount computed in server action: (unitPrice * qty) - discount
  // No maximum on discount — unrestricted per founder decision
  totalAmount        Decimal        @db.Decimal(10, 2)
  paymentMethod      PaymentMethod
  paymentStatus      PaymentStatus  @default(PENDING)
  deliveryStatus     DeliveryStatus @default(PENDING)
  officerId          String
  notes              String?
  // Automatic reminder fields
  lastReminderSentAt DateTime?
  reminderCount      Int            @default(0)
  saleDate           DateTime       @default(now())
  deletedAt          DateTime?      // soft delete
  createdAt          DateTime       @default(now())
  updatedAt          DateTime       @updatedAt

  officer  User     @relation(fields: [officerId], references: [id])
  school   School?  @relation(fields: [schoolId], references: [id])
  receipt  Receipt?

  @@map("sales")
}

model Receipt {
  id            String   @id @default(cuid())
  receiptNumber String   @unique   // HB-REC-2026-001
  saleId        String   @unique
  // Auto-created in the same transaction as the Sale — always exists
  generatedAt   DateTime @default(now())
  pdfUrl        String?  // future: Vercel Blob

  sale Sale @relation(fields: [saleId], references: [id])

  @@map("receipts")
}

model Expense {
  id             String          @id @default(cuid())
  expenseCode    String          @unique   // EXP-2026-001
  category       ExpenseCategory
  amount         Decimal         @db.Decimal(10, 2)
  vendor         String?
  expenseDate    DateTime
  description    String?
  receiptUrl     String?
  status         ExpenseStatus   @default(PENDING)
  approvedById   String?
  submittedById  String
  deletedAt      DateTime?       // soft delete
  createdAt      DateTime        @default(now())
  updatedAt      DateTime        @updatedAt

  submittedBy User @relation(fields: [submittedById], references: [id])

  @@map("expenses")
}

model Revenue {
  id              String        @id @default(cuid())
  revenueCode     String        @unique   // REV-2026-001
  source          RevenueSource
  amount          Decimal       @db.Decimal(10, 2)
  revenueDate     DateTime
  paymentMethod   PaymentMethod
  referenceNumber String?
  notes           String?
  // Auto-created from Sale when paymentStatus → PAID
  saleId          String?       @unique
  createdAt       DateTime      @default(now())

  @@map("revenues")
}

// ─── CRM ─────────────────────────────────────────────────────────────────────

model School {
  id                String         @id @default(cuid())
  name              String
  address           String?
  contactPerson     String?
  phoneNumber       String?
  email             String?
  studentPopulation Int?
  schoolType        SchoolType
  pipelineStatus    PipelineStatus @default(NEW_LEAD)
  notes             String?
  deletedAt         DateTime?      // soft delete
  createdAt         DateTime       @default(now())
  updatedAt         DateTime       @updatedAt

  sales        Sale[]
  outreachLogs OutreachLog[]

  @@map("schools")
}

model OutreachLog {
  id           String    @id @default(cuid())
  schoolId     String
  officerId    String
  activity     String
  followUpDate DateTime?
  loggedAt     DateTime  @default(now())

  school School @relation(fields: [schoolId], references: [id])

  @@map("outreach_logs")
}

// ─── TEAM ────────────────────────────────────────────────────────────────────

model Task {
  id          String     @id @default(cuid())
  title       String
  description String?
  status      TaskStatus @default(TODO)
  deadline    DateTime?
  assigneeId  String?
  creatorId   String
  deletedAt   DateTime?  // soft delete
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt

  assignee User? @relation("TaskAssignee", fields: [assigneeId], references: [id])
  creator  User  @relation("TaskCreator", fields: [creatorId], references: [id])

  @@map("tasks")
}

model ActivityLog {
  id         String   @id @default(cuid())
  userId     String
  action     String
  entityType String
  entityId   String
  createdAt  DateTime @default(now())

  user User @relation(fields: [userId], references: [id])

  @@map("activity_logs")
}
```

### 0.3 Auto-Computation Rules (Application Layer)

Both `totalCost` (PrintBatch) and `totalAmount` (Sale) are computed in the Server Action **before** the DB write. This avoids needing DB triggers and keeps Prisma schema simple.

```typescript
// lib/compute.ts

/** PrintBatch: totalCost = costPerUnit × quantityPrinted */
export function computeBatchTotalCost(costPerUnit: number, quantityPrinted: number): number {
  return parseFloat((costPerUnit * quantityPrinted).toFixed(2))
}

/** Sale: totalAmount = (unitPrice × quantity) - discount */
export function computeSaleTotal(unitPrice: number, qty: number, discount: number): number {
  const gross = unitPrice * qty
  const net = gross - discount
  return parseFloat(Math.max(0, net).toFixed(2)) // floor at 0
}
```

Server action usage:

```typescript
// app/(dashboard)/inventory/batches/actions.ts
"use server"
export async function createPrintBatch(formData: unknown) {
  const data = CreateBatchSchema.parse(formData)
  const totalCost = computeBatchTotalCost(data.costPerUnit, data.quantityPrinted)

  await prisma.$transaction(async (tx) => {
    await tx.printBatch.create({ data: { ...data, totalCost } })
    await tx.inventory.upsert({
      where: { bookTitle: data.bookTitle },
      update: { totalPrinted: { increment: data.quantityPrinted } },
      create: { bookTitle: data.bookTitle, totalPrinted: data.quantityPrinted },
    })
  })
}
```

### 0.4 Receipt Auto-Creation

Every sale creates its receipt atomically. There is no separate "generate receipt" step — the receipt record always exists by the time the user is redirected.

```typescript
// Inside createSale transaction:
await prisma.$transaction(async (tx) => {
  const sale = await tx.sale.create({ data: { ...data, totalAmount, officerId } })
  await tx.receipt.create({
    data: {
      saleId: sale.id,
      receiptNumber: await generateCode("HB-REC", tx),
    },
  })
  await tx.inventory.updateMany({ data: { totalSold: { increment: data.quantityPurchased } } })
  await tx.activityLog.create({ ... })
  // If paymentStatus === PAID, also create Revenue record:
  if (data.paymentStatus === "PAID") {
    await tx.revenue.create({
      data: {
        revenueCode: await generateCode("REV", tx),
        source: "BOOK_SALES",
        amount: totalAmount,
        revenueDate: new Date(),
        paymentMethod: data.paymentMethod,
        saleId: sale.id,
      },
    })
  }
})
```

### 0.5 Soft Delete Pattern

All soft-deleted models use this pattern consistently:

```typescript
// lib/db-utils.ts

/** Standard filter to exclude soft-deleted records */
export const notDeleted = { deletedAt: null }

// Usage in queries:
await prisma.sale.findMany({ where: { ...notDeleted, officerId } })

// Soft delete helper:
export async function softDelete(model: string, id: string) {
  return (prisma as any)[model].update({
    where: { id },
    data: { deletedAt: new Date() },
  })
}
```

SUPER_ADMIN can view deleted records by passing `includeDeleted: true` to queries (admin-only filter toggle in the UI).

### 0.6 Auth Setup

Follow PRD section 5 exactly. After bootstrap:

- Create `auth.ts` at project root
- Create `middleware.ts` at project root
- Create `lib/auth-utils.ts` with `requireRole()`
- Seed the founder user: the `signIn` callback auto-grants `SUPER_ADMIN` when email matches `SUPER_ADMIN_EMAIL`

---

## Phase 1 — Core Operations (Weeks 2–3)

### 1.1 Inventory Module

**Files to create:**
```
app/(dashboard)/inventory/
  page.tsx                  ← stock status table
  batches/
    page.tsx                ← paginated batch list
    new/
      page.tsx              ← create batch form
  actions.ts                ← createPrintBatch, markDamaged
```

**Key behaviors:**
- `createPrintBatch` computes `totalCost` = `costPerUnit × quantityPrinted` before writing
- `totalPrinted` on `Inventory` is incremented atomically in the same transaction
- Available stock displayed as computed value: `totalPrinted - totalSold - reserved - damaged`
- Low stock alert threshold: < 20 units (triggers dashboard warning)

### 1.2 Sales Module

**Files to create:**
```
app/(dashboard)/sales/
  page.tsx                  ← sales list with filters
  new/
    page.tsx                ← create sale form
  [id]/
    page.tsx                ← sale detail
    receipt/
      page.tsx              ← receipt preview (HTML)
  actions.ts
```

**Key behaviors:**
- Form fields: customer name, phone, school (optional dropdown), category, quantity, unit price, discount (unrestricted), payment method, payment status, delivery status, notes
- `totalAmount` shown live in the form as a calculated read-only field: `(unitPrice × qty) - discount`
- On submit: stock check → transaction (sale + receipt + inventory update + activity log + revenue if PAID)
- After submit: redirect to `/sales/[id]/receipt`
- SALES_OFFICER sees only own sales; SUPER_ADMIN and FINANCE_OFFICER see all

### 1.3 Receipt Module

**Files to create:**
```
app/(dashboard)/sales/[id]/receipt/
  page.tsx                  ← HTML receipt preview + share buttons
app/api/receipts/[id]/
  route.ts                  ← PDF generation endpoint
lib/pdf/
  receipt.tsx               ← @react-pdf/renderer component
  styles.ts                 ← shared PDF style tokens
```

**Receipt PDF contents (English, per decision):**
- Header: "HOA Wellness — Her-Berty" (logo placeholder text until asset provided)
- Receipt number: `HB-REC-{YYYY}-{NNN}`
- Date issued
- Customer name, phone number
- Sales officer name
- Book title, quantity, unit price, discount (if any), **total amount**
- Payment method, payment status
- HOA Wellness contact details
- Footer: "Thank you for supporting HOA Wellness"

**Share options on receipt page:**
- Download PDF (`?dl=1`)
- Print (`window.print()`)
- WhatsApp share link
- Email (`mailto:`)

---

## Phase 2 — Finance & CRM (Week 4)

### 2.1 Expense Tracking

**Files to create:**
```
app/(dashboard)/expenses/
  page.tsx
  new/page.tsx
  [id]/page.tsx
  actions.ts                ← createExpense, approveExpense, softDeleteExpense
```

**Key behaviors:**
- `ExpenseStatus` enum: `PENDING | APPROVED | REJECTED` (replaces boolean `approvedById` check)
- Only `APPROVED` expenses count in P&L
- Soft delete: SUPER_ADMIN only; sets `deletedAt`
- Receipt image upload: store URL (or base64 flag for v1; Vercel Blob in v1.1)

### 2.2 Revenue Management

**Files to create:**
```
app/(dashboard)/reports/revenue/
  page.tsx
  actions.ts                ← createRevenue (manual entries)
```

**Key behaviors:**
- Revenue auto-created from Sale (paymentStatus = PAID) — see Phase 1 transaction
- When a PENDING sale is later marked PAID, a Revenue record is created then:

```typescript
// In updateSalePaymentStatus action:
if (newStatus === "PAID" && oldStatus !== "PAID") {
  await tx.revenue.create({
    data: {
      revenueCode: await generateCode("REV", tx),
      source: "BOOK_SALES",
      amount: sale.totalAmount,
      revenueDate: new Date(),
      paymentMethod: sale.paymentMethod,
      saleId: sale.id,
    },
  })
}
```

### 2.3 School Outreach CRM

**Files to create:**
```
app/(dashboard)/schools/
  page.tsx                  ← CRM list with pipeline filter
  new/page.tsx
  [id]/
    page.tsx                ← school detail + outreach timeline
    log/page.tsx            ← log activity form
  actions.ts
```

**Key behaviors:**
- Pipeline badge colors: NEW_LEAD=gray, CONTACTED=blue, INTERESTED=yellow, NEGOTIATING=orange, CONFIRMED=green, CLOSED=slate
- Outreach log timeline renders all `OutreachLog` entries for the school in reverse chronological order
- Follow-up dates within 7 days surface in dashboard alerts panel

---

## Phase 3 — Team & Reports (Week 5)

### 3.1 Team Management

**Files to create:**
```
app/(dashboard)/team/
  page.tsx                  ← task board (kanban columns)
  tasks/
    new/page.tsx
  actions.ts
```

### 3.2 Reports & Analytics

**Files to create:**
```
app/(dashboard)/reports/
  page.tsx                  ← report selector
  profit-loss/page.tsx
  sales/page.tsx
  expenses/page.tsx
lib/reports/
  profit-loss.ts            ← data computation
  csv.ts                    ← CSV generation helper
app/api/reports/[type]/
  route.ts                  ← PDF + CSV download endpoints
```

**Report data sources:**

| Report | Query |
|---|---|
| P&L | `SUM(revenues.amount) - SUM(expenses where status=APPROVED)` |
| Sales | `sales WHERE deletedAt IS NULL`, filterable by date / officer / school |
| Expenses | `expenses WHERE deletedAt IS NULL AND status=APPROVED`, filterable by category / date |
| Revenue | `revenues` joined with `sales` |

---

## Phase 4 — Automation & Polish (Week 6)

### 4.1 Automatic Payment Reminders

Per founder decision: **automatic reminders** for pending payments.

Implementation using **Vercel Cron**:

```json
// vercel.json
{
  "crons": [
    {
      "path": "/api/cron/payment-reminders",
      "schedule": "0 8 * * *"
    }
  ]
}
```

```typescript
// app/api/cron/payment-reminders/route.ts
import { prisma } from "@/lib/prisma"
import { notDeleted } from "@/lib/db-utils"

export async function GET(req: Request) {
  // Verify Vercel cron secret
  const authHeader = req.headers.get("authorization")
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 })
  }

  const pendingSales = await prisma.sale.findMany({
    where: {
      ...notDeleted,
      paymentStatus: { in: ["PENDING", "PARTIAL"] },
      // Only remind if not reminded in last 3 days
      OR: [
        { lastReminderSentAt: null },
        { lastReminderSentAt: { lt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) } },
      ],
    },
    include: { officer: true, school: true },
  })

  for (const sale of pendingSales) {
    // Log a reminder activity entry (dashboard alert)
    await prisma.activityLog.create({
      data: {
        userId: sale.officerId,
        action: `Payment reminder: ${sale.saleCode} — ${sale.customerName} owes ${sale.totalAmount}`,
        entityType: "Sale",
        entityId: sale.id,
      },
    })
    // Update reminder tracking
    await prisma.sale.update({
      where: { id: sale.id },
      data: {
        lastReminderSentAt: new Date(),
        reminderCount: { increment: 1 },
      },
    })
  }

  return Response.json({ reminded: pendingSales.length })
}
```

Add `CRON_SECRET` to environment variables.

### 4.2 Dashboard Alerts Panel

Alerts are surfaced on `/dashboard` from three sources:
1. Stock < 20 → "Low stock warning"
2. Pending payments → count + link to `/sales?paymentStatus=PENDING`
3. Follow-up due → `OutreachLog.followUpDate <= today + 3 days`
4. Recent reminder logs from `ActivityLog` (entityType = "Sale", last 24h)

### 4.3 Mobile QA Checklist

- All tables: horizontal scroll on < 768px OR card-based layout
- Forms: single-column stacked on mobile
- Receipt preview: readable at 375px viewport
- Kanban board: vertical scroll per column on mobile
- Test on iPhone SE (375px) and standard Android (360px)

### 4.4 generateCode Utility

```typescript
// lib/generate-code.ts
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
  const count = await (tx as any)[model].count({
    where: { createdAt: { gte: startOfYear } },
  })
  const seq = String(count + 1).padStart(3, "0")
  return `${prefix}-${year}-${seq}`
}
```

---

## Phase 5 — Deploy & Handoff (Week 7)

### 5.1 Vercel Deployment Checklist

- [ ] Connect GitHub repo to Vercel
- [ ] Add all env vars (prod + preview): `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `NEXT_PUBLIC_APP_URL`, `SUPER_ADMIN_EMAIL`, `CRON_SECRET`
- [ ] Set `AUTH_URL` = `https://hoa-hub.vercel.app` in production
- [ ] Add redirect URI in Google Cloud Console: `https://hoa-hub.vercel.app/api/auth/callback/google`
- [ ] Use Neon **pooled** connection URL with `?pgbouncer=true&connection_limit=1`
- [ ] Add `"build": "prisma generate && prisma migrate deploy && next build"` to `package.json`
- [ ] Add `vercel.json` with cron config

### 5.2 Seed Data

Create `prisma/seed.ts`:
- Create Super Admin user record (matching `SUPER_ADMIN_EMAIL`)
- Create one `Inventory` entry for "Her-Berty" with `totalPrinted: 0`
- Create sample roles: one of each (SALES_OFFICER, OUTREACH_OFFICER, FINANCE_OFFICER)

```bash
npx prisma db seed
```

### 5.3 Logo Handoff Instructions (When Ready)

When the HOA Wellness logo PNG/SVG is provided:
1. Convert to base64: `base64 -i logo.png`
2. Store the base64 string in `lib/pdf/logo-base64.ts` as a constant
3. In `lib/pdf/receipt.tsx`, replace the placeholder text with `<Image src={logoBase64} style={styles.logo} />`
4. Rebuild and redeploy

---

## File/Folder Structure (Complete)

```
hoa-hub/
├── app/
│   ├── (auth)/
│   │   └── login/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx               ← sidebar + nav
│   │   ├── dashboard/page.tsx
│   │   ├── inventory/
│   │   │   ├── page.tsx
│   │   │   ├── batches/
│   │   │   │   ├── page.tsx
│   │   │   │   └── new/page.tsx
│   │   │   └── actions.ts
│   │   ├── sales/
│   │   │   ├── page.tsx
│   │   │   ├── new/page.tsx
│   │   │   ├── [id]/
│   │   │   │   ├── page.tsx
│   │   │   │   └── receipt/page.tsx
│   │   │   └── actions.ts
│   │   ├── expenses/
│   │   │   ├── page.tsx
│   │   │   ├── new/page.tsx
│   │   │   ├── [id]/page.tsx
│   │   │   └── actions.ts
│   │   ├── schools/
│   │   │   ├── page.tsx
│   │   │   ├── new/page.tsx
│   │   │   ├── [id]/
│   │   │   │   ├── page.tsx
│   │   │   │   └── log/page.tsx
│   │   │   └── actions.ts
│   │   ├── reports/
│   │   │   ├── page.tsx
│   │   │   ├── profit-loss/page.tsx
│   │   │   ├── sales/page.tsx
│   │   │   ├── expenses/page.tsx
│   │   │   └── revenue/page.tsx
│   │   ├── team/
│   │   │   ├── page.tsx
│   │   │   ├── tasks/new/page.tsx
│   │   │   └── actions.ts
│   │   └── settings/
│   │       ├── page.tsx             ← user management (SUPER_ADMIN only)
│   │       └── actions.ts
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts
│   │   ├── receipts/[id]/route.ts
│   │   ├── reports/[type]/route.ts
│   │   └── cron/
│   │       └── payment-reminders/route.ts
│   ├── globals.css
│   └── layout.tsx
├── lib/
│   ├── prisma.ts                    ← Prisma client singleton
│   ├── auth-utils.ts                ← requireRole()
│   ├── compute.ts                   ← totalCost, totalAmount helpers
│   ├── generate-code.ts             ← generateCode()
│   ├── db-utils.ts                  ← notDeleted, softDelete
│   ├── pdf/
│   │   ├── receipt.tsx
│   │   ├── report.tsx
│   │   └── styles.ts
│   └── reports/
│       ├── profit-loss.ts
│       └── csv.ts
├── components/
│   ├── ui/                          ← shadcn components
│   ├── nav/sidebar.tsx
│   ├── dashboard/kpi-card.tsx
│   ├── sales/sale-form.tsx
│   ├── inventory/batch-form.tsx
│   ├── receipt/receipt-preview.tsx
│   └── shared/
│       ├── data-table.tsx
│       ├── pagination.tsx
│       └── soft-delete-badge.tsx
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── auth.ts
├── middleware.ts
├── vercel.json
├── .env.local
└── package.json
```

---

## Key Business Logic Summary

| Trigger | Auto-computation |
|---|---|
| Create PrintBatch | `totalCost = costPerUnit × quantityPrinted`; `Inventory.totalPrinted += quantityPrinted` |
| Create Sale | `totalAmount = (unitPrice × qty) − discount`; Receipt created; `Inventory.totalSold += qty`; Revenue created if PAID |
| Mark Sale as PAID | Revenue record created (`source: BOOK_SALES`) |
| Soft delete any record | `deletedAt = NOW()` set; record excluded from all standard queries |
| Daily cron (08:00 UTC) | Pending/Partial sales not reminded in 3 days → ActivityLog reminder entry + `lastReminderSentAt` updated |
| Follow-up date ≤ today+3 | Dashboard alerts panel surfaces the OutreachLog |

---

*HOA Hub Implementation Plan — Prepared 2026-05-25*
