import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { captcha } from "better-auth/plugins";
import { getDb, schema } from "../db";
import { copySamplesTo } from "../samples";

export function oauthProviders() {
  return {
    github: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  };
}

function createAuth() {
  const providers = oauthProviders();
  const socialProviders: Record<string, { clientId: string; clientSecret: string }> = {};
  if (providers.github) socialProviders.github = { clientId: process.env.GITHUB_CLIENT_ID!, clientSecret: process.env.GITHUB_CLIENT_SECRET! };
  if (providers.google) socialProviders.google = { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET! };
  const plugins = [nextCookies()];
  const turnstile = process.env.TURNSTILE_SECRET_KEY;
  return betterAuth({
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification, rateLimit: schema.rateLimit },
    }),
    emailAndPassword: { enabled: true, minPasswordLength: 8, autoSignIn: true },
    socialProviders,
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: { "/sign-in/email": { window: 60, max: 10 }, "/sign-up/email": { window: 60, max: 5 } },
    },
    databaseHooks: { user: { create: { after: async (created) => { await copySamplesTo(created.id); } } } },
    plugins: turnstile ? [...plugins, captcha({ provider: "cloudflare-turnstile", secretKey: turnstile, endpoints: ["/sign-up/email"] })] : plugins,
  });
}

type Auth = ReturnType<typeof createAuth>;
const holder = globalThis as unknown as { __fleetsimAuth?: Auth };

export function getAuth(): Auth {
  if (!holder.__fleetsimAuth) holder.__fleetsimAuth = createAuth();
  return holder.__fleetsimAuth;
}
