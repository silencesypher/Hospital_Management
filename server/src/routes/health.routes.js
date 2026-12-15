import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

// GET /api/health
router.get('/', async (req, res) => {
  let database = 'up';

  try {
    // The simplest possible query: if it works, the database is reachable
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    database = 'down';
  }

  // 503 = "Service Unavailable": the server is running but can't do its job
  res.status(database === 'up' ? 200 : 503).json({
    status: database === 'up' ? 'ok' : 'error',
    database,
  });
});

export default router;
