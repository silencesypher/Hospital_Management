// Seed script: fills the database with the data the app needs to start.
// Run it with: npm run db:seed
import { prisma } from '../src/lib/prisma.js';
import { hashPassword } from '../src/lib/password.js';

async function main() {
  const name = process.env.SEED_ADMIN_NAME || 'Admin';
  // Stored lowercase so it matches how login looks emails up
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env before seeding');
  }

  // upsert = update if the email exists, otherwise insert.
  // This makes the script safe to run many times without creating duplicates.
  const admin = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name,
      email,
      password: await hashPassword(password),
      role: 'ADMIN',
    },
  });

  console.log(`Admin user ready: ${admin.email} (id ${admin.id})`);
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
