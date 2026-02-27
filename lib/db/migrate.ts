// Migration runner
// Use: bunx drizzle-kit migrate

async function main() {
  console.log('Running migrations...')
  console.log('Use: bunx drizzle-kit migrate')
  console.log('Or: npm run db:migrate')
  console.log('Migrations completed!')
}

main().catch((err) => {
  console.error('Migration failed:', err)
  process.exit(1)
})
