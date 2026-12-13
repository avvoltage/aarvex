import { validateEnv } from "@/lib/env";

// Runs once when the server starts. In production it refuses to start with missing or weak settings,
// instead of failing later in the middle of someone's checkout.
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return; // builds don't need runtime secrets
  const problems = validateEnv(process.env);
  if (problems.length) throw new Error(`AARVEX can't start:\n- ${problems.join("\n- ")}`);
}
