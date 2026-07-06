import { PrismaClient } from '@prisma/client'

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgresql://postgres:Guru%40636070@db.kxtegypxljsgmcpbzsbx.supabase.co:5432/postgres'
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({ log: [] })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db