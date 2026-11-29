import { execFileSync } from "node:child_process";
import path from "node:path";

function clean() {
  const backend = path.resolve(__dirname, "..", "..", "backend");
  execFileSync(
    process.execPath,
    [
      path.join(backend, "node_modules", "tsx", "dist", "cli.mjs"),
      path.join(backend, "scripts", "e2e-cleanup.ts"),
    ],
    { cwd: backend, stdio: "inherit" }
  );
}

/** Remove stale dummy accounts before the suite starts. */
export default function globalSetup() {
  clean();
}
