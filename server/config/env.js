import "dotenv/config";
import { z } from "zod";

const emptyToUndefined = (v) => (v === "" ? undefined : v);
const optionalString = z.preprocess(emptyToUndefined, z.string().optional());

const schema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(8080),
  MONGO: z.string().min(1, "MongoDB connection string is required"),
  // Secrets for signing tokens. Generate with:
  //   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  JWT: z.string().min(32, "must be at least 32 characters"),
  JWT_REFRESH_SECRET: z.string().min(32, "must be at least 32 characters"),
  // Comma-separated list of allowed browser origins.
  CLIENT_URL: z.string().min(1, "CLIENT_URL is required"),
  COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),
  // Secure flag on the refresh cookie. Defaults to on in production. It must
  // stay on when SameSite=none. Set "false" only for plain-HTTP staging.
  COOKIE_SECURE: z.enum(["true", "false"]).optional(),
  // Optional cookie Domain (e.g. ".example.com" to share it across subdomains).
  COOKIE_DOMAIN: optionalString,
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .optional(),
  // Number of reverse proxies in front of the API (for correct client IPs).
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  // Firebase Admin (optional): without these, /auth/google answers 503.
  FIREBASE_PROJECT_ID: optionalString,
  FIREBASE_CLIENT_EMAIL: optionalString,
  FIREBASE_PRIVATE_KEY: optionalString,
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:");
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join(".") || "env"}: ${issue.message}`);
  }
  console.error("See server/.env.example.");
  process.exit(1);
}

const raw = parsed.data;
const problems = [];

if (raw.JWT === raw.JWT_REFRESH_SECRET) {
  problems.push("JWT and JWT_REFRESH_SECRET must be different");
}

const clientOrigins = raw.CLIENT_URL.split(",")
  .map((s) => s.trim())
  .filter(Boolean)
  .map((s) => {
    try {
      return new URL(s).origin;
    } catch {
      problems.push(`CLIENT_URL contains an invalid URL: "${s}"`);
      return null;
    }
  })
  .filter(Boolean);

const cookieSecure = raw.COOKIE_SECURE
  ? raw.COOKIE_SECURE === "true"
  : raw.NODE_ENV === "production";

if (raw.COOKIE_SAMESITE === "none" && !cookieSecure) {
  problems.push("COOKIE_SAMESITE=none requires a Secure cookie (HTTPS)");
}

if (problems.length) {
  console.error("Invalid environment configuration:");
  problems.forEach((p) => console.error(`  - ${p}`));
  process.exit(1);
}

const firebaseVars = [
  raw.FIREBASE_PROJECT_ID,
  raw.FIREBASE_CLIENT_EMAIL,
  raw.FIREBASE_PRIVATE_KEY,
];

export const env = {
  ...raw,
  clientOrigins,
  isProd: raw.NODE_ENV === "production",
  isTest: raw.NODE_ENV === "test",
  cookieSecure,
  logLevel: raw.LOG_LEVEL ?? (raw.NODE_ENV === "test" ? "silent" : "info"),
  firebaseConfigured: firebaseVars.every(Boolean),
};
