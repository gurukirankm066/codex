import { PrismaClient } from '@prisma/client'

// Only load dotenv in development (local), NOT in production (Catalyst sets env vars)
if (process.env.NODE_ENV !== 'production') {
  try {
    const { config } = require('dotenv')
    config({ path: process.cwd() + '/.env.local', override: true })
    config({ path: process.cwd() + '/.env', override: true })
  } catch {}
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'production' ? ['error'] : [],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db