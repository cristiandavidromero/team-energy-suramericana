import { defineConfig } from "drizzle-kit";

// Solo genera el SQL de las migraciones. Para aplicarlas: `npm run db:migrate`.
export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema.ts",
  out: "./drizzle",
});
