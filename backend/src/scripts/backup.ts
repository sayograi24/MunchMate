import Database from "better-sqlite3";
import { chmodSync, mkdirSync, readdirSync, renameSync, statfsSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { env } from "../config/env.js";

process.umask(0o077);
const folder = process.env.GRAB24_BACKUP_DIR || "/var/backups/grab24";
mkdirSync(folder, { recursive: true, mode: 0o700 });
const source = new Database(env.DB_PATH, { readonly: true, fileMustExist: true });
const name = "grab24-" + new Date().toISOString().replace(/[:.]/g, "-") + ".db";
const target = join(folder, name);
const temp = target + ".partial";
try {
  const space = statfsSync(folder);
  const bytes = Number(source.pragma("page_count", { simple: true })) *
    Number(source.pragma("page_size", { simple: true }));
  if (space.bavail * space.bsize < bytes + 1024 ** 3) {
    throw new Error("Insufficient disk space to retain 1 GiB free after backup");
  }
  await source.backup(temp);
  chmodSync(temp, 0o600);
  const copy = new Database(temp, { readonly: true, fileMustExist: true });
  try {
    if (copy.pragma("integrity_check", { simple: true }) !== "ok") throw new Error("Backup integrity check failed");
    copy.prepare("SELECT id FROM users LIMIT 1").get();
  } finally {
    copy.close();
  }
  renameSync(temp, target);
  console.log("Verified SQLite backup", target);
} finally {
  source.close();
  for (const suffix of ["", "-shm", "-wal"]) {
    try { unlinkSync(temp + suffix); } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    }
  }
}

// Rotate only snapshots created by this job, after a verified replacement exists.
const snapshots = readdirSync(folder).filter(file =>
  /^grab24-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z\.db$/.test(file)
).sort();
for (const file of snapshots.slice(0, -7)) unlinkSync(join(folder, file));
