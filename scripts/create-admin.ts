/**
 * Creates the first administrator, or resets the password of an existing one.
 * Reads ADMIN_EMAIL, ADMIN_NAME and ADMIN_PASSWORD from the environment. Without ADMIN_PASSWORD a
 * random password is generated and printed once; it is stored only as a hash.
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { hashPassword, passwordProblem } from "../lib/auth/password";
import { prisma } from "../lib/db";

async function main() {
  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Set ADMIN_EMAIL to a valid address first.");
  const generated = !process.env.ADMIN_PASSWORD;
  const password = process.env.ADMIN_PASSWORD || randomBytes(15).toString("base64url");
  const problem = passwordProblem(password);
  if (problem) throw new Error(`ADMIN_PASSWORD: ${problem}`);
  const role = await prisma.role.findUnique({ where: { key: "owner" } });
  if (!role) throw new Error("Run `npm run db:seed` first.");

  const passwordHash = await hashPassword(password);
  const user = await prisma.adminUser.upsert({
    where: { email },
    create: { email, name: process.env.ADMIN_NAME || "Administrator", passwordHash, roleId: role.id },
    update: { passwordHash, active: true, sessions: { deleteMany: {} } },
  });
  console.log(`Administrator ready: ${user.email}`);
  if (generated) console.log(`Generated password (shown once): ${password}`);
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
