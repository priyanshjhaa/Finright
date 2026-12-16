/**
 * Seeds FAKE demo data (see src/lib/demo/seed.ts). Usage: npm run db:seed -- --reset
 */
import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  // Imported after dotenv so the DB client sees DATABASE_URL.
  const { seedDemo } = await import("@/lib/demo/seed");
  const reset = process.argv.includes("--reset");
  const r = await seedDemo({ reset });
  if (!r.seeded) console.log(`Database already has ${r.existing} cases. Re-run with --reset to wipe and reseed (deletes ALL cases).`);
  else console.log(`Seeded ${r.experts} experts and ${r.cases} cases:`, r.stages);
  process.exit(0);
}

main().catch((e) => {
  console.error("Seed failed:", (e as Error).message);
  process.exit(1);
});
