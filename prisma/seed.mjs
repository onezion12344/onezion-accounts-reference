// Seeds a local admin account. Requires SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD.
// Run with: npm run db:seed (or docker compose exec app npx prisma db seed)
import { PrismaClient } from "@prisma/client";
import { hash } from "@node-rs/argon2";

const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
const adminPassword = process.env.SEED_ADMIN_PASSWORD;

if (!email || !adminPassword) {
  console.log(
    "Seed skipped: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to create or update a local admin.",
  );
  process.exit(0);
}

if (adminPassword.length < 10) {
  console.error("SEED_ADMIN_PASSWORD must be at least 10 characters.");
  process.exit(1);
}

const prisma = new PrismaClient();

try {
  const adminPasswordHash = await hash(adminPassword, {
    // Argon2id (numeric value: the binding exposes the enum as a const enum).
    algorithm: 2,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });

  const user = await prisma.user.upsert({
    where: { email },
    create: {
      email,
      emailVerifiedAt: new Date(),
      adminPasswordHash,
      displayName: "Local Admin",
      role: "ADMIN",
    },
    update: {
      emailVerifiedAt: new Date(),
      adminPasswordHash,
      role: "ADMIN",
      disabledAt: null,
    },
  });

  console.log(`Seeded admin ${user.email} (${user.id}).`);
} finally {
  await prisma.$disconnect();
}
