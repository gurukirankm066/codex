import { PrismaClient } from '@prisma/client'

// Fallback: use Supabase directly if DATABASE_URL is not set
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgresql://postgres.qfdiajswvoodbwpmjscu:Guru%40636070@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres'
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: [],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db