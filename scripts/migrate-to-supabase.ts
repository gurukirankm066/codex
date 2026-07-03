/**
 * CrimeSight AI — SQLite → Supabase Migration Script
 *
 * This script:
 * 1. Reads ALL data from the local SQLite database using Prisma
 * 2. Pushes the Prisma schema to the Supabase PostgreSQL database
 * 3. Inserts all data into Supabase tables (respecting FK order)
 *
 * Usage:
 *   SUPABASE_DIRECT_URL="postgresql://..." bun run scripts/migrate-to-supabase.ts
 *
 * Get your Supabase connection string from:
 *   Supabase Dashboard → Project Settings → Database → Connection string → URI
 *
 * The connection string looks like:
 *   postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres
 */

import { PrismaClient } from '@prisma/client'

// ── Config ──────────────────────────────────────────────────────────────────

const SUPABASE_URL = process.env.SUPABASE_DIRECT_URL!
if (!SUPABASE_URL) {
  console.error('❌ SUPABASE_DIRECT_URL not set')
  console.error('')
  console.error('Get it from: Supabase Dashboard → Settings → Database → Connection string → URI')
  console.error('Then run:')
  console.error('  SUPABASE_DIRECT_URL="postgresql://..." bun run scripts/migrate-to-supabase.ts')
  process.exit(1)
}

// ── Table insertion order (respecting data dependencies) ────────────────────

const TABLE_ORDER = [
  'State',
  'District',
  'Unit',
  'Rank',
  'Designation',
  'UserRole',
  'Employee',
  'CrimeType',
  'CrimeCategory',
  'Act',
  'Section',
  'EvidenceType',
  'VehicleType',
  'CaseMaster',
  'Suspect',
  'Victim',
  'Witness',
  'Evidence',
  'Property',
  'Vehicle',
  'ArrestSurrender',
  'Chargesheet',
  'InvestigationActivity',
  'CaseAssignment',
] as const

type TableName = (typeof TABLE_ORDER)[number]

// ── Helpers ─────────────────────────────────────────────────────────────────

function progressBar(current: number, total: number, label: string, width = 40) {
  const pct = Math.round((current / total) * 100)
  const filled = Math.round((current / total) * width)
  const bar = '█'.repeat(filled) + '░'.repeat(width - filled)
  process.stdout.write(`\r  ${bar} ${pct}% — ${label} (${current}/${total})`)
}

// ── Step 1: Export all data from SQLite ─────────────────────────────────────

async function exportFromSQLite() {
  console.log('\n📦 Step 1: Exporting data from SQLite...\n')

  const sqlite = new PrismaClient({
    datasources: { db: { url: 'file:./db/custom.db' } },
  })

  const allData: Record<string, any[]> = {}
  let totalRows = 0

  for (const table of TABLE_ORDER) {
    const rows = await (sqlite[table as keyof typeof sqlite] as any).findMany()
    allData[table] = rows
    totalRows += rows.length
    console.log(`  ✅ ${table}: ${rows.length} rows`)
  }

  await sqlite.$disconnect()

  console.log(`\n  📊 Total: ${totalRows} rows across ${TABLE_ORDER.length} tables\n`)
  return allData
}

// ── Step 2: Push schema to Supabase & generate client ───────────────────────

async function setupSupabaseSchema() {
  console.log('🏗️  Step 2: Pushing schema to Supabase...\n')

  // Write temporary .env for prisma db push
  const fs = await import('fs')
  const envBackup = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf-8') : null
  fs.writeFileSync('.env', `DATABASE_URL="${SUPABASE_URL}"\nDIRECT_DATABASE_URL="${SUPABASE_URL}"\n`)

  const { execSync } = await import('child_process')

  try {
    console.log('  Running prisma generate...')
    execSync('npx prisma generate', { stdio: 'inherit', cwd: process.cwd() })

    console.log('  Running prisma db push (creating tables in Supabase)...')
    execSync('npx prisma db push --accept-data-loss', { stdio: 'inherit', cwd: process.cwd() })

    console.log('\n  ✅ Schema pushed successfully!\n')
  } catch (err: any) {
    console.error('\n  ❌ Schema push failed:', err.message)
    // Restore .env
    if (envBackup) fs.writeFileSync('.env', envBackup)
    process.exit(1)
  }

  // Restore .env
  if (envBackup) fs.writeFileSync('.env', envBackup)

  // Regenerate with restored env (will be overwritten again when connecting to Supabase)
  execSync('npx prisma generate', { stdio: 'pipe', cwd: process.cwd() })
}

// ── Step 3: Import data to Supabase using pg (raw SQL) ─────────────────────

async function importToSupabase(allData: Record<string, any[]>) {
  console.log('🚀 Step 3: Importing data to Supabase...\n')

  const pg = await import('pg')
  const pool = new pg.Pool({ connectionString: SUPABASE_URL })

  let totalImported = 0
  let totalFailed = 0

  for (const table of TABLE_ORDER) {
    const rows = allData[table]
    if (rows.length === 0) {
      console.log(`  ⏭️  ${table}: 0 rows (skipped)`)
      continue
    }

    // Get column names from first row
    const columns = Object.keys(rows[0])
    const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ')
    const sql = `INSERT INTO "${table}" (${columns.map(c => `"${c}"`).join(', ')}) VALUES (${placeholders}) ON CONFLICT ("ROWID") DO NOTHING`

    let imported = 0
    let failed = 0

    // Batch insert (100 rows at a time for progress)
    for (let i = 0; i < rows.length; i++) {
      const values = columns.map(col => {
        const val = rows[i][col]
        if (val === null || val === undefined) return null
        if (typeof val === 'boolean') return val
        if (typeof val === 'number') return val
        return String(val)
      })

      try {
        await pool.query(sql, values)
        imported++
      } catch (err: any) {
        if (failed === 0) {
          console.log(`\n  ⚠️  First error in ${table}: ${err.message?.slice(0, 100)}`)
        }
        failed++
      }

      if ((i + 1) % 100 === 0 || i === rows.length - 1) {
        progressBar(i + 1, rows.length, table)
      }
    }

    console.log(` ✅ ${imported} imported` + (failed > 0 ? `, ⚠️ ${failed} failed` : ''))
    totalImported += imported
    totalFailed += failed
  }

  await pool.end()

  console.log(`\n  📊 Import complete: ${totalImported} rows imported, ${totalFailed} failed\n`)
  return { totalImported, totalFailed }
}

// ── Step 4: Verify ──────────────────────────────────────────────────────────

async function verify() {
  console.log('🔍 Step 4: Verifying Supabase data...\n')

  const supabasePrisma = new PrismaClient({
    datasources: { db: { url: SUPABASE_URL } },
  })

  let allGood = true
  for (const table of TABLE_ORDER) {
    try {
      const count = await (supabasePrisma[table as keyof typeof supabasePrisma] as any).count()
      const check = count > 0 ? '✅' : '⚠️ '
      console.log(`  ${check} ${table}: ${count} rows`)
      if (count === 0 && table !== 'State') allGood = false
    } catch (err: any) {
      console.log(`  ❌ ${table}: ${err.message?.slice(0, 80)}`)
      allGood = false
    }
  }

  await supabasePrisma.$disconnect()
  console.log('')

  if (allGood) {
    console.log('🎉 Migration verified successfully!\n')
  } else {
    console.log('⚠️  Some tables may need attention.\n')
  }

  return allGood
}

// ── Main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log('')
  console.log('╔══════════════════════════════════════════════════════════╗')
  console.log('║     CrimeSight AI — SQLite → Supabase Migration         ║')
  console.log('║     Karnataka State Police Datathon 2026                ║')
  console.log('╚══════════════════════════════════════════════════════════╝')
  console.log('')

  const startTime = Date.now()

  // Step 1: Export
  const allData = await exportFromSQLite()

  // Step 2: Push schema
  await setupSupabaseSchema()

  // Step 3: Import
  const { totalImported, totalFailed } = await importToSupabase(allData)

  // Step 4: Verify
  const ok = await verify()

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1)

  console.log('═══════════════════════════════════════════════════════════')
  console.log(`  ✨ Done in ${elapsed}s`)
  console.log(`  📊 ${totalImported} rows migrated, ${totalFailed} failures`)
  console.log('═══════════════════════════════════════════════════════════')
  console.log('')
  console.log('📝 Next steps:')
  console.log('  1. Update your .env file:')
  console.log('     DATABASE_URL="postgresql://postgres.[ref]:[pass]@...pooler.supabase.com:6543/postgres?pgbouncer=true"')
  console.log('     DIRECT_DATABASE_URL="postgresql://postgres.[ref]:[pass]@...pooler.supabase.com:6543/postgres"')
  console.log('  2. Run: bun run db:generate')
  console.log('  3. Run: bun run dev')
  console.log('')

  if (!ok) process.exit(1)
}

main().catch(err => {
  console.error('Fatal error:', err)
  process.exit(1)
})