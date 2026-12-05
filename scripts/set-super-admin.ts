/**
 * Creates or updates the platform operator (SUPER_ADMIN) account.
 *
 *   SUPER_ADMIN_EMAIL=you@example.com SUPER_ADMIN_PASSWORD='...' \
 *     npx tsx --env-file=<your env file> scripts/set-super-admin.ts
 *
 * The password is read from the environment, never from this file, and is
 * stored only as a bcrypt hash. Add RETIRE_OTHER_SUPER_ADMINS=1 to deactivate
 * every other SUPER_ADMIN account in the same run (they are deactivated, not
 * deleted, and can be switched back on). Touches only SUPER_ADMIN users, who
 * have no company; no company's users or data are read or changed.
 */
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { hash } from "bcryptjs";

const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.SUPER_ADMIN_PASSWORD;
if (!process.env.DATABASE_URL || !email || !password) {
  console.error("Set DATABASE_URL, SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD.");
  process.exit(1);
}

const url = new URL(process.env.DATABASE_URL);
const prisma = new PrismaClient({
  adapter: new PrismaMariaDb({
    host: url.hostname,
    port: url.port ? parseInt(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    connectionLimit: 2,
  }),
});

async function main() {
  const existing = await prisma.user.findUnique({ where: { email: email! } });
  if (existing && existing.role !== "SUPER_ADMIN") {
    throw new Error(`${email} already belongs to a company user (${existing.role}). Pick another address.`);
  }
  const passwordHash = await hash(password!, 12);
  await prisma.user.upsert({
    where: { email: email! },
    update: { passwordHash, isActive: true },
    create: { email: email!, name: "Platform Admin", passwordHash, role: "SUPER_ADMIN", isActive: true },
  });
  console.log(`${existing ? "Updated" : "Created"} super admin ${email}`);

  const others = await prisma.user.findMany({
    where: { role: "SUPER_ADMIN", email: { not: email! }, isActive: true },
    select: { id: true, email: true },
  });
  if (others.length === 0) return;
  if (process.env.RETIRE_OTHER_SUPER_ADMINS === "1") {
    await prisma.user.updateMany({ where: { id: { in: others.map((o) => o.id) } }, data: { isActive: false } });
    console.log(`Deactivated other super admins: ${others.map((o) => o.email).join(", ")}`);
  } else {
    console.log(`Other active super admins (unchanged): ${others.map((o) => o.email).join(", ")}`);
  }
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
