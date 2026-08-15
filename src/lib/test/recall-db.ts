import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { PrismaClient } from "@prisma/client";

export interface TestDb {
  prisma: PrismaClient;
  cleanup: () => Promise<void>;
}

const require = createRequire(import.meta.url);

function prismaCliPath(): string {
  // Local prisma CLI entry (node_modules/prisma/build/index.js) — avoids
  // npx/npm shim resolution issues on Windows.
  const pkgDir = dirname(require.resolve("prisma/package.json"));
  return join(pkgDir, "build", "index.js");
}

/**
 * Creates an isolated, disposable SQLite database for integration tests.
 * The schema is pushed with `prisma db push` against a unique temp file —
 * the development database (dev.db) is NEVER touched.
 */
export async function createTestDb(): Promise<TestDb> {
  const dir = mkdtempSync(join(tmpdir(), "recall-test-"));
  const file = join(dir, "test.db");
  const url = "file:" + file.replace(/\\/g, "/");

  execFileSync(process.execPath, [prismaCliPath(), "db", "push", "--skip-generate"], {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });

  const prisma = new PrismaClient({
    datasources: { db: { url } },
    log: ["error"],
  });

  return {
    prisma,
    cleanup: async () => {
      await prisma.$disconnect().catch(() => undefined);
      rmSync(dir, { recursive: true, force: true });
    },
  };
}