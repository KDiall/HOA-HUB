import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  // Check if super admin email is set
  const superAdminEmail = process.env.SUPER_ADMIN_EMAIL
  
  if (!superAdminEmail) {
    console.log("SUPER_ADMIN_EMAIL not set, skipping seed")
    return
  }

  // Create Super Admin user
  const superAdmin = await prisma.user.upsert({
    where: { email: superAdminEmail },
    update: {},
    create: {
      email: superAdminEmail,
      name: "Super Admin",
      role: "SUPER_ADMIN",
      isActive: true,
    },
  })

  console.log("Super Admin created:", superAdmin.id)

  // Create initial inventory for Her-Berty
  const inventory = await prisma.inventory.upsert({
    where: { bookTitle: "Her-Berty" },
    update: {},
    create: {
      bookTitle: "Her-Berty",
      totalPrinted: 0,
      totalSold: 0,
      reserved: 0,
      damaged: 0,
    },
  })

  console.log("Inventory created:", inventory.id)

  // Create sample users for each role (optional, for testing)
  const sampleUsers = [
    { email: "sales@hoawellness.org", name: "Sales Officer", role: "SALES_OFFICER" as const },
    { email: "outreach@hoawellness.org", name: "Outreach Officer", role: "OUTREACH_OFFICER" as const },
    { email: "finance@hoawellness.org", name: "Finance Officer", role: "FINANCE_OFFICER" as const },
  ]

  for (const userData of sampleUsers) {
    await prisma.user.upsert({
      where: { email: userData.email },
      update: {},
      create: {
        email: userData.email,
        name: userData.name,
        role: userData.role,
        isActive: true,
      },
    })
    console.log(`${userData.role} created:`, userData.email)
  }

  console.log("\nSeed completed successfully!")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
