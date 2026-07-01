#!/bin/bash
# ──────────────────────────────────────────
# CrimeSight AI — Local Setup Script
# ──────────────────────────────────────────

set -e
echo ""
echo "╔══════════════════════════════════════════════╗"
echo "║       CrimeSight AI — Setup Script          ║"
echo "║       Karnataka State Police Datathon 2026   ║"
echo "╚══════════════════════════════════════════════╝"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
  echo "❌ Node.js not found. Install Node.js 18+ from https://nodejs.org"
  echo "   Or install Bun from https://bun.sh"
  exit 1
fi

NODE_VERSION=$(node -v | sed 's/v//' | cut -d. -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
  echo "❌ Node.js 18+ required. You have $(node -v)"
  exit 1
fi
echo "✅ Node.js $(node -v) detected"

# Check package manager
if command -v bun &> /dev/null; then
  PKG="bun"
  echo "✅ Using Bun"
elif command -v npm &> /dev/null; then
  PKG="npm"
  echo "✅ Using npm"
else
  echo "❌ No package manager found. Install npm or bun."
  exit 1
fi

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
$PKG install

# Setup .env if missing
if [ ! -f .env ]; then
  if [ -f .env.example ]; then
    cp .env.example .env
    echo "✅ Created .env from .env.example"
  else
    echo "DATABASE_URL=file:../db/custom.db" > .env
    echo "✅ Created .env"
  fi
else
  echo "✅ .env already exists"
fi

# Generate Prisma client
echo ""
echo "🔧 Generating Prisma client..."
npx prisma generate

# Check database
if [ -f db/custom.db ]; then
  echo "✅ Database found (db/custom.db) — 8,353 cases ready"
else
  echo "⚠️  No database found. Creating schema..."
  npx prisma db push
  echo "   Run '$PKG run seed' to import 8,353 sample cases from CSVs"
fi

echo ""
echo "╔══════════════════════════════════════════════╗"
echo "║              Setup Complete! ✅               ║"
echo "╠══════════════════════════════════════════════╣"
echo "║                                              ║"
echo "║  Run the app:                                ║"
echo "║    $PKG run dev                              ║"
echo "║                                              ║"
echo "║  Then open: http://localhost:3000             ║"
echo "║                                              ║"
echo "╚══════════════════════════════════════════════╝"
echo ""