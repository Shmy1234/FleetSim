import { defineConfig } from "drizzle-kit";

export default defineConfig({
  breakpoints: false,
  dialect: "postgresql",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
});
