# HOA Hub — Product Requirements Document

**Version:** 1.0.0  
**Status:** Draft  
**Last Updated:** 2026-05-25  
**Author:** Her-Berty Operations & Admin (HOA) Wellness  
**Audience:** Engineering Lead / Senior Engineer  

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Goals & Success Metrics](#2-goals--success-metrics)
3. [Tech Stack & Architecture](#3-tech-stack--architecture)
4. [Environment Setup](#4-environment-setup)
5. [Authentication & Authorization](#5-authentication--authorization)
6. [Database Schema](#6-database-schema)
7. [Module Specifications](#7-module-specifications)
8. [API Design](#8-api-design)
9. [Receipt Generation](#9-receipt-generation)
10. [Non-Functional Requirements](#10-non-functional-requirements)
11. [Deployment](#11-deployment)
12. [Out of Scope (v1.0)](#12-out-of-scope-v10)
13. [Open Questions](#13-open-questions)

---

## 1. Project Overview

**Product Name:** HOA Hub  
**Full Name:** Her-Berty Operations & Sales Management System  
**Organization:** HOA Wellness  

HOA Hub is an internal operations platform for HOA Wellness to manage book inventory, sales, expenses, revenue, school outreach, team tasks, and financial reporting — starting with the **Her-Berty** book product line.

The system is **invite-only**, accessible to a controlled team of operators, and deployed as a web application optimized for both desktop and mobile browsers.

---

## 2. Goals & Success Metrics

### Primary Goals

| Goal | Measurable Outcome |
|---|---|
| Real-time inventory awareness | Stock count is always accurate after each sale/batch |
| Full sales traceability | Every sale has an associated receipt and officer |
| Expense visibility | All expenses are categorized and exportable |
| School pipeline management | Each school has a trackable outreach status |
| Financial reporting | P&L report generatable in under 30 seconds |

### MVP Scope (v1.0)

The following modules are in scope for v1.0:

- Dashboard
- Inventory Management
- Sales Management & Receipt Generation
- Expense Tracking
- School Outreach CRM
- Reports & Analytics
- Team Management

---

## 3. Tech Stack & Architecture

### Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14+ (App Router) |
| Language | TypeScript |
| UI Components | shadcn/ui + Tailwind CSS |
| ORM | Prisma |
| Database | Neon (PostgreSQL) — single database, multiple schemas |
| Authentication | NextAuth.js v5 (Auth.js) with Google OAuth |
| PDF Generation | @react-pdf/renderer (server-side) |
| Deployment | Vercel |

### Architecture Overview

```
┌────────────────────────────────────────────┐
│                 Vercel (Host)               │
│                                            │
│  ┌──────────────────────────────────────┐  │
│  │         Next.js App Router           │  │
│  │                                      │  │
│  │  /app                                │  │
│  │    /(auth)         → Login page      │  │
│  │    /(dashboard)    → Protected area  │  │
│  │      /dashboard                      │  │
│  │      /inventory                      │  │
│  │      /sales                          │  │
│  │      /expenses                       │  │
│  │      /schools                        │  │
│  │      /reports                        │  │
│  │      /team                           │  │
│  │      /settings     → Super Admin     │  │
│  │                                      │  │
│  │  /api                                │  │
│  │    /auth/[...nextauth]               │  │
│  │    /receipts/[id]  → PDF endpoint    │  │
│  └──────────────────────────────────────┘  │
│                                            │
│  ┌──────────────────────────────────────┐  │
│  │      Prisma ORM  ←→  Neon DB        │  │
│  │      (PostgreSQL, multi-schema)      │  │
│  └──────────────────────────────────────┘  │
└────────────────────────────────────────────┘
```

### Neon Schema Layout

```
neon_database
├── schema: auth          → NextAuth tables (users, accounts, sessions)
├── schema: operations    → inventory, sales, receipts, expenses, revenue
├── schema: crm           → schools, outreach pipeline
└── schema: team          → tasks, assignments, activity logs
```

---

## 4. Environment Setup

### Prerequisites

```bash
node >= 20.x
npm >= 10.x
```

### Install Dependencies

```bash
npx create-next-app@latest hoa-hub --typescript --tailwind --app
cd hoa-hub

# ORM & database
npm install prisma @prisma/client
npm install @neondatabase/serverless

# Auth
npm install next-auth@beta @auth/prisma-adapter

# UI
npx shadcn@latest init
npx shadcn@latest add button card table input label badge dialog dropdown-menu

# PDF generation
npm install @react-pdf/renderer

# Utilities
npm install date-fns nanoid zod
npm install -D @types/node
```

### Environment Variables

Create `.env.local` at project root. **Never commit this file.**

```env
# Database
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"

# NextAuth
AUTH_SECRET="generate-with: openssl rand -base64 32"
AUTH_URL="http://localhost:3000"

# Google OAuth
AUTH_GOOGLE_ID="your-google-client-id"
AUTH_GOOGLE_SECRET="your-google-client-secret"

# App config
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Founder account (email whitelist for super admin auto-grant)
SUPER_ADMIN_EMAIL="founder@example.com"
```

On Vercel: add all of the above under **Project → Settings → Environment Variables**.  
Set `AUTH_URL` to your production Vercel URL for the production environment.

### Prisma Initialization

```bash
npx prisma init
```

Update `prisma/schema.prisma` to target Neon (see Database Schema section below).  
After schema is defined:

```bash
npx prisma migrate dev --name init
npx prisma generate
```

---

## 5. Authentication & Authorization

### Overview

- Authentication is via **Google OAuth only** (NextAuth.js v5 / Auth.js).
- The system is **invite-only**. No self-registration. The Super Admin creates user accounts and assigns roles.
- The **Super Admin** is identified by matching the authenticated Google email against `SUPER_ADMIN_EMAIL` in env. This check happens in the NextAuth `signIn` callback.
- All other users must exist in the `User` table (created by Super Admin) with an assigned role before they can access the system. If a Google account signs in but has no matching `User` record, access is denied.

### Roles & Permissions

| Permission | SUPER_ADMIN | SALES_OFFICER | OUTREACH_OFFICER | FINANCE_OFFICER |
|---|---|---|---|---|
| Dashboard | ✅ | ✅ | ✅ | ✅ |
| Inventory — view | ✅ | ✅ | ❌ | ✅ |
| Inventory — create/edit batch | ✅ | ❌ | ❌ | ❌ |
| Sales — create sale | ✅ | ✅ | ❌ | ❌ |
| Sales — view all sales | ✅ | own only | ❌ | ✅ |
| Receipts — generate | ✅ | ✅ | ❌ | ❌ |
| Expenses — add | ✅ | ❌ | ❌ | ✅ |
| Expenses — approve | ✅ | ❌ | ❌ | ✅ |
| Schools — view/add/edit | ✅ | ❌ | ✅ | ❌ |
| Reports — export | ✅ | ❌ | ❌ | ✅ |
| Team — manage tasks | ✅ | own only | own only | own only |
| Settings — users/roles | ✅ | ❌ | ❌ | ❌ |
| Delete any record | ✅ | ❌ | ❌ | ❌ |

### NextAuth Config (`auth.ts`)

```typescript
// auth.ts (project root)
import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"
import type { Role } from "@prisma/client"

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [Google],
  callbacks: {
    async signIn({ user }) {
      // Allow founder unconditionally (bootstraps super admin)
      if (user.email === process.env.SUPER_ADMIN_EMAIL) return true

      // All other users must have a pre-created record
      const existing = await prisma.user.findUnique({
        where: { email: user.email! },
      })
      return !!existing
    },
    async session({ session, user }) {
      // Attach role to session
      const dbUser = await prisma.user.findUnique({
        where: { email: user.email },
        select: { id: true, role: true },
      })
      session.user.id = dbUser?.id ?? user.id
      session.user.role = dbUser?.role ?? "SUPER_ADMIN"
      return session
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
})
```

### Route Protection

Use Next.js middleware to protect all routes under `/(dashboard)`:

```typescript
// middleware.ts (project root)
import { auth } from "@/auth"

export default auth((req) => {
  const isLoggedIn = !!req.auth
  const isProtected = req.nextUrl.pathname.startsWith("/dashboard") ||
                      req.nextUrl.pathname.startsWith("/inventory") ||
                      req.nextUrl.pathname.startsWith("/sales") ||
                      req.nextUrl.pathname.startsWith("/expenses") ||
                      req.nextUrl.pathname.startsWith("/schools") ||
                      req.nextUrl.pathname.startsWith("/reports") ||
                      req.nextUrl.pathname.startsWith("/team") ||
                      req.nextUrl.pathname.startsWith("/settings")

  if (isProtected && !isLoggedIn) {
    return Response.redirect(new URL("/login", req.url))
  }
})

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
```

Role-level enforcement is done inside Server Components and API Route Handlers using a `requireRole()` helper:

```typescript
// lib/auth-utils.ts
import { auth } from "@/auth"
import type { Role } from "@prisma/client"

export async function requireRole(allowed: Role[]) {
  const session = await auth()
  if (!session) throw new Error("UNAUTHENTICATED")
  if (!allowed.includes(session.user.role as Role)) throw new Error("FORBIDDEN")
  return session
}
```

---

## 6. Database Schema

### Prisma Schema (`prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DATABASE_URL")
}

// ─── ENUMS ──────────────────────────────────────────────────────────────────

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

// ─── AUTH SCHEMA ─────────────────────────────────────────────────────────────

model User {
  id            String    @id @default(cuid())
  name          String?
  email         String    @unique
  emailVerified DateTime?
  image         String?
  role          Role      @default(SALES_OFFICER)
  isActive      Boolean   @default(true)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  accounts      Account[]
  sessions      Session[]
  sales         Sale[]
  expenses      Expense[]
  tasks         Task[]     @relation("TaskAssignee")
  createdTasks  Task[]     @relation("TaskCreator")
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

// ─── OPERATIONS SCHEMA ───────────────────────────────────────────────────────

model PrintBatch {
  id               String   @id @default(cuid())
  batchCode        String   @unique  // e.g. BATCH-2026-001
  bookTitle        String
  printingDate     DateTime
  printerName      String
  quantityPrinted  Int
  costPerUnit      Decimal  @db.Decimal(10, 2)
  totalCost        Decimal  @db.Decimal(10, 2)
  deliveryDate     DateTime?
  notes            String?
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  @@map("print_batches")
}

model Inventory {
  id             String   @id @default(cuid())
  bookTitle      String   @unique
  totalPrinted   Int      @default(0)
  totalSold      Int      @default(0)
  reserved       Int      @default(0)
  damaged        Int      @default(0)
  updatedAt      DateTime @updatedAt

  // availableStock = totalPrinted - totalSold - reserved - damaged (computed in app layer)

  @@map("inventory")
}

model Sale {
  id               String         @id @default(cuid())
  saleCode         String         @unique  // e.g. SALE-2026-001
  customerName     String
  phoneNumber      String?
  schoolId         String?
  organization     String?
  category         SaleCategory
  quantityPurchased Int
  unitPrice        Decimal        @db.Decimal(10, 2)
  discount         Decimal        @default(0) @db.Decimal(10, 2)
  totalAmount      Decimal        @db.Decimal(10, 2)
  paymentMethod    PaymentMethod
  paymentStatus    PaymentStatus  @default(PENDING)
  deliveryStatus   DeliveryStatus @default(PENDING)
  officerId        String
  saleDate         DateTime       @default(now())
  createdAt        DateTime       @default(now())
  updatedAt        DateTime       @updatedAt

  officer   User     @relation(fields: [officerId], references: [id])
  school    School?  @relation(fields: [schoolId], references: [id])
  receipt   Receipt?

  @@map("sales")
}

model Receipt {
  id             String   @id @default(cuid())
  receiptNumber  String   @unique  // e.g. HB-REC-2026-001
  saleId         String   @unique
  generatedAt    DateTime @default(now())
  pdfUrl         String?  // Vercel Blob URL (future) or base64 flag

  sale Sale @relation(fields: [saleId], references: [id])

  @@map("receipts")
}

model Expense {
  id           String          @id @default(cuid())
  expenseCode  String          @unique  // e.g. EXP-2026-001
  category     ExpenseCategory
  amount       Decimal         @db.Decimal(10, 2)
  vendor       String?
  expenseDate  DateTime
  description  String?
  receiptUrl   String?
  approvedById String?
  submittedById String
  createdAt    DateTime        @default(now())
  updatedAt    DateTime        @updatedAt

  submittedBy  User  @relation(fields: [submittedById], references: [id])

  @@map("expenses")
}

model Revenue {
  id              String        @id @default(cuid())
  revenueCode     String        @unique  // e.g. REV-2026-001
  source          RevenueSource
  amount          Decimal       @db.Decimal(10, 2)
  revenueDate     DateTime
  paymentMethod   PaymentMethod
  referenceNumber String?
  notes           String?
  createdAt       DateTime      @default(now())

  @@map("revenues")
}

// ─── CRM SCHEMA ──────────────────────────────────────────────────────────────

model School {
  id               String         @id @default(cuid())
  name             String
  address          String?
  contactPerson    String?
  phoneNumber      String?
  email            String?
  studentPopulation Int?
  schoolType       SchoolType
  pipelineStatus   PipelineStatus @default(NEW_LEAD)
  notes            String?
  createdAt        DateTime       @default(now())
  updatedAt        DateTime       @updatedAt

  sales       Sale[]
  outreachLogs OutreachLog[]

  @@map("schools")
}

model OutreachLog {
  id           String   @id @default(cuid())
  schoolId     String
  officerId    String
  activity     String   // e.g. "Sent proposal", "Scheduled meeting"
  followUpDate DateTime?
  loggedAt     DateTime @default(now())

  school School @relation(fields: [schoolId], references: [id])

  @@map("outreach_logs")
}

// ─── TEAM SCHEMA ─────────────────────────────────────────────────────────────

model Task {
  id          String     @id @default(cuid())
  title       String
  description String?
  status      TaskStatus @default(TODO)
  deadline    DateTime?
  assigneeId  String?
  creatorId   String
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt

  assignee User? @relation("TaskAssignee", fields: [assigneeId], references: [id])
  creator  User  @relation("TaskCreator", fields: [creatorId], references: [id])

  @@map("tasks")
}

model ActivityLog {
  id         String   @id @default(cuid())
  userId     String
  action     String   // e.g. "Created sale SALE-2026-001"
  entityType String   // e.g. "Sale", "Expense"
  entityId   String
  createdAt  DateTime @default(now())

  user User @relation(fields: [userId], references: [id])

  @@map("activity_logs")
}
```

### Auto-Increment Codes

Sequential codes (e.g. `SALE-2026-001`, `HB-REC-2026-001`) are generated at the **application layer**, not via DB sequences, to allow year-based resets. Implement a `generateCode(prefix, model)` utility that counts existing records for the current year and pads to 3 digits.

---

## 7. Module Specifications

### Module 1 — Dashboard

**Route:** `/dashboard`  
**Allowed Roles:** All

**Server-side data fetching (React Server Component):**

```
KPI Cards:
  - Total Books Printed     → SUM(inventory.totalPrinted)
  - Total Books Sold        → SUM(inventory.totalSold)
  - Remaining Stock         → totalPrinted - totalSold - reserved - damaged
  - Total Revenue           → SUM(revenues.amount) + SUM(sales where paymentStatus=PAID)
  - Total Expenses          → SUM(expenses.amount)
  - Net Profit              → Revenue - Expenses
  - Pending Payments        → COUNT(sales where paymentStatus=PENDING)
  - Schools Reached         → COUNT(schools where pipelineStatus != NEW_LEAD)

Charts (recharts or shadcn charts):
  - Monthly Sales (bar chart) — last 12 months
  - Revenue vs Expenses (line chart) — last 12 months
  - Top Buying Schools (horizontal bar)
  - Sales by Category (pie chart)

Alerts panel:
  - Stock < 20 units → "Low stock warning"
  - Pending payments > 0 → count + link
  - OutreachLogs with followUpDate <= today+3 days
```

---

### Module 2 — Inventory Management

**Routes:** `/inventory`, `/inventory/batches`, `/inventory/batches/new`  
**Allowed Roles:** SUPER_ADMIN (write), SALES_OFFICER + FINANCE_OFFICER (read)

**Features:**

- List all print batches with pagination (10 per page)
- Create new print batch → auto-updates `Inventory.totalPrinted`
- View stock status table per book title:
  - Available = `totalPrinted - totalSold - reserved - damaged`
  - Reserved, Sold, Damaged as separate columns
- Mark stock as damaged/lost (SUPER_ADMIN only)

**Business rule:** Creating a sale automatically decrements `Inventory.totalSold` via a Prisma transaction. Both the `Sale` create and `Inventory` update must be atomic.

---

### Module 3 — Sales Management

**Routes:** `/sales`, `/sales/new`, `/sales/[id]`  
**Allowed Roles:** SUPER_ADMIN (all), SALES_OFFICER (create + view own), FINANCE_OFFICER (view all)

**Create Sale flow:**

1. Fill form → validate with Zod
2. Check inventory: `availableStock >= quantityPurchased`, else reject
3. Prisma transaction:
   - Create `Sale` record
   - Create `Receipt` record with auto-generated receipt number
   - Decrement `Inventory.totalSold`
   - Write `ActivityLog` entry
4. Redirect to receipt view `/sales/[id]/receipt`

**Filters on sales list:**

- Date range picker
- School (dropdown from Schools table)
- Payment status (PAID / PENDING / PARTIAL)
- Sales officer (SUPER_ADMIN only sees this filter)

**SALES_OFFICER restriction:** Query is scoped to `WHERE officerId = session.user.id` unless role is SUPER_ADMIN or FINANCE_OFFICER.

---

### Module 4 — Receipt Generation

**Routes:** `/sales/[id]/receipt` (view), `/api/receipts/[id]` (PDF download)  
**Allowed Roles:** SUPER_ADMIN, SALES_OFFICER (own sales only)

**Receipt number format:** `HB-REC-{YYYY}-{NNN}` — e.g. `HB-REC-2026-001`

**PDF generation:**

- Rendered server-side at `/api/receipts/[id]` using `@react-pdf/renderer`
- Returns `Content-Type: application/pdf` with `Content-Disposition: inline` for preview, `attachment` for download
- Receipt contains:
  - HOA Wellness logo (embed as base64 in the PDF component)
  - Receipt number
  - Customer name, phone
  - Items: book title, quantity, unit price, discount, total
  - Payment method
  - Sales officer name
  - Date
  - HOA Wellness contact details

**Share options (client-side):**

- Download PDF → GET `/api/receipts/[id]?dl=1`
- Print → `window.print()` on the HTML receipt preview
- WhatsApp → `https://wa.me/?text=...` with receipt number + payment summary
- Email → `mailto:` link

---

### Module 5 — Expense Tracking

**Routes:** `/expenses`, `/expenses/new`, `/expenses/[id]`  
**Allowed Roles:** SUPER_ADMIN (all), FINANCE_OFFICER (add + approve + export)

**Expense code format:** `EXP-{YYYY}-{NNN}`

**Approval flow:**

- FINANCE_OFFICER or SUPER_ADMIN can mark an expense as approved (`approvedById` is set)
- Unapproved expenses are excluded from P&L reports until approved

**Analytics (server-computed):**

- Monthly expense total (last 6 months)
- Breakdown by category (pie chart)
- Month-over-month comparison

---

### Module 6 — Revenue Management

**Routes:** `/reports/revenue` (embedded in Reports module)  
**Allowed Roles:** SUPER_ADMIN, FINANCE_OFFICER

**Revenue code format:** `REV-{YYYY}-{NNN}`

Revenue entries that come from `Sale` records (paymentStatus = PAID) are auto-created when a sale is marked paid. Manual revenue entries (donations, grants, etc.) are added separately.

---

### Module 7 — School Outreach CRM

**Routes:** `/schools`, `/schools/new`, `/schools/[id]`, `/schools/[id]/log`  
**Allowed Roles:** SUPER_ADMIN (all), OUTREACH_OFFICER (view + add + update)

**Pipeline stages (in order):**

```
NEW_LEAD → CONTACTED → INTERESTED → NEGOTIATING → CONFIRMED → CLOSED
```

**Per school view includes:**

- School details
- Pipeline status badge (color-coded)
- Outreach log timeline (all `OutreachLog` entries for this school)
- Associated sales (books ordered)
- "Log Activity" button → creates `OutreachLog` entry with optional follow-up date

**CRM list view filters:**

- Pipeline status
- School type (PUBLIC / PRIVATE)
- Upcoming follow-ups (followUpDate within next 7 days)

---

### Module 8 — Team Management

**Routes:** `/team`, `/team/tasks`, `/team/tasks/new`  
**Allowed Roles:** SUPER_ADMIN (all), others (view + update own tasks)

**Features:**

- Task board (TODO / IN_PROGRESS / DONE columns)
- Create task with title, description, deadline, assignee
- SUPER_ADMIN can assign to any user
- Other roles can only update status of tasks assigned to them
- Activity log feed (recent actions across the system, SUPER_ADMIN only)

---

### Module 9 — Reports & Analytics

**Routes:** `/reports`, `/reports/profit-loss`, `/reports/sales`, `/reports/expenses`  
**Allowed Roles:** SUPER_ADMIN, FINANCE_OFFICER

**Report types:**

| Report | Data Source | Export Formats |
|---|---|---|
| Profit & Loss | revenues - expenses (approved only) | PDF, CSV |
| Sales Report | sales (filterable by date/officer/school) | PDF, CSV |
| Expense Report | expenses (filterable by category/date) | PDF, CSV |
| Revenue Report | revenues + paid sales | PDF, CSV |

**Export implementation:**

- PDF → server-side using `@react-pdf/renderer`, same pattern as receipts
- CSV → plain text generation, `Content-Type: text/csv`

---

## 8. API Design

All data mutations go through **Next.js Server Actions** or **Route Handlers**. Use Server Actions for form submissions, Route Handlers for file downloads (PDFs, CSVs).

### Server Action Pattern

```typescript
// app/(dashboard)/sales/actions.ts
"use server"

import { requireRole } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { revalidatePath } from "next/cache"

const CreateSaleSchema = z.object({
  customerName: z.string().min(1),
  quantityPurchased: z.number().int().positive(),
  unitPrice: z.number().positive(),
  // ... all fields
})

export async function createSale(formData: unknown) {
  const session = await requireRole(["SUPER_ADMIN", "SALES_OFFICER"])
  const data = CreateSaleSchema.parse(formData)

  // Check stock
  const inventory = await prisma.inventory.findFirst()
  const available = inventory.totalPrinted - inventory.totalSold - inventory.reserved - inventory.damaged
  if (available < data.quantityPurchased) {
    throw new Error("Insufficient stock")
  }

  await prisma.$transaction(async (tx) => {
    const sale = await tx.sale.create({ data: { ...data, officerId: session.user.id } })
    await tx.receipt.create({ data: { saleId: sale.id, receiptNumber: await generateCode("HB-REC", tx) } })
    await tx.inventory.updateMany({ data: { totalSold: { increment: data.quantityPurchased } } })
    await tx.activityLog.create({ data: { userId: session.user.id, action: `Created sale ${sale.saleCode}`, entityType: "Sale", entityId: sale.id } })
  })

  revalidatePath("/sales")
  revalidatePath("/dashboard")
}
```

### Route Handler Pattern (PDF)

```typescript
// app/api/receipts/[id]/route.ts
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { renderReceiptPDF } from "@/lib/pdf/receipt"

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const session = await auth()
  if (!session) return new Response("Unauthorized", { status: 401 })

  const receipt = await prisma.receipt.findUnique({
    where: { id: params.id },
    include: { sale: { include: { officer: true, school: true } } },
  })
  if (!receipt) return new Response("Not found", { status: 404 })

  // Role check: Sales Officer can only access own receipts
  if (session.user.role === "SALES_OFFICER" && receipt.sale.officerId !== session.user.id) {
    return new Response("Forbidden", { status: 403 })
  }

  const pdfBuffer = await renderReceiptPDF(receipt)
  const dl = new URL(req.url).searchParams.get("dl") === "1"

  return new Response(pdfBuffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": dl
        ? `attachment; filename="receipt-${receipt.receiptNumber}.pdf"`
        : `inline; filename="receipt-${receipt.receiptNumber}.pdf"`,
    },
  })
}
```

---

## 9. Receipt Generation

### PDF Component (`lib/pdf/receipt.tsx`)

```typescript
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer"
import { renderToBuffer } from "@react-pdf/renderer"

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: "Helvetica", backgroundColor: "#FFFFFF" },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 24 },
  title: { fontSize: 20, fontWeight: "bold", color: "#4B0082" },  // Deep Purple
  label: { fontSize: 10, color: "#888888", marginBottom: 2 },
  value: { fontSize: 12, color: "#1A1A1A", marginBottom: 8 },
  table: { border: "1pt solid #E5E7EB", borderRadius: 4, marginTop: 16 },
  tableRow: { flexDirection: "row", borderBottom: "1pt solid #E5E7EB", padding: 8 },
  total: { fontSize: 14, fontWeight: "bold", color: "#4B0082" },
})

export async function renderReceiptPDF(receipt: ReceiptWithRelations): Promise<Buffer> {
  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Logo + Company name */}
        {/* Receipt number, date */}
        {/* Customer details */}
        {/* Line items table */}
        {/* Total, payment method */}
        {/* Footer: contact details */}
      </Page>
    </Document>
  )
  return await renderToBuffer(doc)
}
```

Full implementation of the receipt layout is left to the engineer — the structure above defines the required data and style tokens.

---

## 10. Non-Functional Requirements

### Performance

- Dashboard KPI cards must load within 2 seconds on a standard 4G connection
- PDF generation must complete within 5 seconds
- Sales list pagination: 10 records per page, server-side

### Security

- All routes behind authentication middleware
- Role checks enforced at both middleware and server action / route handler level (defense in depth)
- No sensitive data (API keys, DB URL) in client-side bundles — use Server Components and Server Actions for all DB access
- Activity logs written for all create/update/delete operations

### Mobile

- All pages must be usable on a 375px viewport (iPhone SE baseline)
- shadcn/ui components are responsive by default; use Tailwind responsive prefixes (`sm:`, `md:`) as needed
- Tables on mobile: use horizontal scroll or card-based layout

### Data Integrity

- All money values stored as `Decimal` (never `Float`) to avoid floating-point errors
- Inventory deduction and sale creation always happen inside a Prisma `$transaction`

---

## 11. Deployment

### Vercel Setup

1. Connect the GitHub repo to Vercel
2. Set all environment variables in Vercel Project Settings → Environment Variables (production + preview separately)
3. Set `AUTH_URL` to the production domain (e.g. `https://hoa-hub.vercel.app`)
4. In Google Cloud Console:
   - Add `https://hoa-hub.vercel.app/api/auth/callback/google` to Authorized Redirect URIs
   - Add `https://hoa-hub.vercel.app` to Authorized JavaScript Origins

### Neon Database

- Use **Neon connection pooling URL** for `DATABASE_URL` in production (Vercel functions are serverless — use `@neondatabase/serverless` driver or Prisma's `pgBouncer` mode)
- Add `?pgbouncer=true&connection_limit=1` to the DATABASE_URL for Prisma on serverless

### Prisma Migrations on Vercel

Add to `package.json`:

```json
"scripts": {
  "build": "prisma generate && prisma migrate deploy && next build"
}
```

This runs migrations on every Vercel deployment automatically.

---

## 12. Out of Scope (v1.0)

The following are explicitly deferred to future versions:

| Feature | Target Version |
|---|---|
| E-commerce (public book purchasing) | v2.0 |
| Barcode / QR scanner for inventory | v2.0 |
| SMS notifications | v2.0 |
| Offline data entry | v2.0 |
| AI demand forecasting | v3.0 |
| Multi-product expansion (journals, pads, pant liners) | v2.0 |
| QR code verification on receipts | v1.1 |
| Vercel Blob storage for receipt PDFs | v1.1 |
| WhatsApp Business API integration | v2.0 |

---

## 13. Open Questions

| # | Question | Owner | Status |
|---|---|---|---|
| 1 | What is the exact HOA Wellness logo file format and will it be provided as a PNG/SVG for embedding in PDFs? | Founder | ⏳ Open |
| 2 | What is the base unit price for Her-Berty books? (Needed to seed default pricing) | Founder | ⏳ Open |
| 3 | Should deleted sales be soft-deleted (hidden) or hard-deleted? | Founder | ⏳ Open |
| 4 | Will the platform need multi-language support (e.g. Krio)? | Founder | ⏳ Open |
| 5 | Is there a maximum discount % that Sales Officers can apply, or is it unrestricted? | Founder | ⏳ Open |
| 6 | Should pending payments trigger automated reminders, or is manual follow-up sufficient for v1? | Founder | ⏳ Open |

---

*End of Document — HOA Hub PRD v1.0.0*
