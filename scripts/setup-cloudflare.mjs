import { readFile, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const configPath = resolve(projectRoot, "wrangler.json");
const placeholderId = "00000000-0000-4000-8000-000000000000";
const databaseName = "no-users-online-db";
const wrangler = process.platform === "win32"
  ? resolve(projectRoot, "node_modules/.bin/wrangler.cmd")
  : resolve(projectRoot, "node_modules/.bin/wrangler");

function run(args, options = {}) {
  return spawnSync(wrangler, args, {
    cwd: projectRoot,
    encoding: "utf8",
    ...options,
  });
}

function configuredDatabase(config) {
  return config.d1_databases?.find((entry) => entry.binding === "DB");
}

const originalText = await readFile(configPath, "utf8");
const config = JSON.parse(originalText);
const configured = configuredDatabase(config);
if (configured?.database_id && configured.database_id !== placeholderId) {
  console.log(`Cloudflare D1 is already configured: ${configured.database_name}`);
  process.exit(0);
}

const listResult = run(["d1", "list", "--json", "--config", "wrangler.json"]);
if (listResult.status !== 0) {
  process.stderr.write(listResult.stderr || listResult.stdout || "Cloudflare login is required.\n");
  process.exit(listResult.status ?? 1);
}

let existing;
try {
  existing = JSON.parse(listResult.stdout).find((database) => database.name === databaseName);
} catch {
  console.error("Could not read the Cloudflare D1 database list.");
  process.exit(1);
}

if (existing) {
  config.d1_databases = [{
    binding: "DB",
    database_name: databaseName,
    database_id: existing.uuid,
    migrations_dir: "drizzle",
  }];
  await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`);
  console.log(`Connected existing D1 database: ${databaseName}`);
  process.exit(0);
}

const withoutPlaceholder = { ...config, d1_databases: [] };
await writeFile(configPath, `${JSON.stringify(withoutPlaceholder, null, 2)}\n`);
const createResult = run([
  "d1", "create", databaseName,
  "--location", "apac",
  "--binding", "DB",
  "--update-config",
  "--config", "wrangler.json",
], { stdio: "inherit" });
if (createResult.status !== 0) {
  await writeFile(configPath, originalText);
  process.exit(createResult.status ?? 1);
}

const updated = JSON.parse(await readFile(configPath, "utf8"));
updated.d1_databases = (updated.d1_databases ?? []).map((database) =>
  database.binding === "DB" ? { ...database, migrations_dir: "drizzle" } : database
);
await writeFile(configPath, `${JSON.stringify(updated, null, 2)}\n`);
console.log("Cloudflare D1 is ready. Run: npm run db:migrate:remote");
