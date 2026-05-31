import { spawnSync } from "node:child_process";
import { rmSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const distDir = join(root, "dist");
const output = join(distDir, "tatie.tbp");

mkdirSync(distDir, { recursive: true });

if (existsSync(output)) {
    rmSync(output);
}

const result = spawnSync("zip", ["-qr", output, "tatie"], {
    cwd: join(root, "plugin"),
    stdio: "inherit",
});

if (result.error) {
    throw result.error;
}

if (result.status !== 0) {
    process.exit(result.status || 1);
}

console.log(`Wrote ${output}`);
