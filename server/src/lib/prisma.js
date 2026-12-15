import { PrismaClient } from '@prisma/client';

// One shared Prisma Client for the whole app.
// Import this everywhere instead of creating new clients (each one opens its own connections).
export const prisma = new PrismaClient();
