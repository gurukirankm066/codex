import { PrismaClient } from '@prisma/client'

// Force-load from .env.local / .env to override any inherited shell env
import { config } from 'dotenv'
config({ path: process.cwd() + '/.env.local', override: true })
config({ path: process.cwd() + '/.env', override: true })

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: [],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db