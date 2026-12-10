/**
 * Seed: cities, the first admin user, starter knowledge base.
 * Run: DATABASE_URL=... ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run db:seed
 * Safe to run again (upserts by natural keys).
 */
import { eq } from "drizzle-orm";
import { db, schema } from "../lib/database";
import { hashPassword } from "../lib/security/password";
import { starterKnowledge } from "../content/knowledge";

async function main() {
  const d = db();
  const cityRows = [
    { name: "Warszawa", slug: "warszawa", active: true },
    { name: "Kraków", slug: "krakow", active: false },
    { name: "Wrocław", slug: "wroclaw", active: false },
    { name: "Poznań", slug: "poznan", active: false },
    { name: "Gdańsk", slug: "gdansk", active: false },
    { name: "Łódź", slug: "lodz", active: false },
  ];
  for (const c of cityRows) await d.insert(schema.cities).values(c).onConflictDoNothing();

  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    const existing = await d.query.users.findFirst({ where: eq(schema.users.email, email) });
    if (!existing) {
      await d.insert(schema.users).values({ name: "Admin", email, role: "admin", passwordHash: await hashPassword(password) });
      console.log(`admin user created: ${email}`);
    }
  } else {
    console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set: no admin user created");
  }

  const kb = await d.select({ id: schema.knowledgeBase.id }).from(schema.knowledgeBase).limit(1);
  if (!kb.length) {
    await d.insert(schema.knowledgeBase).values(starterKnowledge);
    console.log(`knowledge base: ${starterKnowledge.length} entries`);
  }
  console.log("seed done");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
