import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { access, copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { delimiter, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const runtime = join(root, ".runtime");
const version = "24.24.0";
const checksums = {
  x64: "97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc",
  arm64: "e182bd1026a6811c5ef22d8380dcc0bbb78006f752ee911f830f9b418e0da22f",
};

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

function run(command, args, env = process.env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, env, stdio: "inherit" });
    child.once("error", reject);
    child.once("exit", (code) => resolve(code ?? 1));
  });
}

async function installRuntime(architecture, folder, node, npm) {
  if (await exists(node) && await exists(npm)) return;

  await mkdir(runtime, { recursive: true });
  const temp = await mkdtemp(join(runtime, "download-"));
  const archive = join(temp, "node.zip");
  const name = `node-v${version}-win-${architecture}`;
  try {
    console.log(`Mengunduh Node.js ${version} untuk Windows ${architecture} dari nodejs.org...`);
    const response = await fetch(`https://nodejs.org/dist/v${version}/${name}.zip`, {
      signal: AbortSignal.timeout(180_000),
    });
    if (!response.ok) throw new Error(`Unduhan Node.js gagal (HTTP ${response.status}).`);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (sha256(bytes) !== checksums[architecture]) {
      throw new Error("Checksum arsip Node.js tidak cocok. Unduhan dibatalkan.");
    }
    await writeFile(archive, bytes);

    const powershell = join(process.env.SystemRoot ?? "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
    const result = await run(powershell, [
      "-NoLogo", "-NoProfile", "-NonInteractive", "-Command",
      "$ErrorActionPreference = 'Stop'; Expand-Archive -LiteralPath $env:JURNAL_NODE_ZIP -DestinationPath $env:JURNAL_NODE_TEMP",
    ], { ...process.env, JURNAL_NODE_ZIP: archive, JURNAL_NODE_TEMP: temp });
    if (result !== 0) throw new Error("Windows gagal mengekstrak arsip Node.js.");

    try {
      await rename(join(temp, name), folder);
    } catch (error) {
      if (!await exists(node) || !await exists(npm)) throw error;
    }
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

async function start(args) {
  if (process.platform !== "win32") throw new Error("Gunakan npm secara langsung pada macOS atau Linux.");
  const detected = process.env.PROCESSOR_ARCHITEW6432?.toLowerCase();
  const architecture = detected === "amd64" ? "x64" : detected === "arm64" ? "arm64" : process.arch;
  if (!Object.hasOwn(checksums, architecture)) throw new Error("Launcher ini memerlukan Windows x64 atau ARM64.");

  const folder = join(runtime, `node-v${version}-win-${architecture}`);
  const node = join(folder, "node.exe");
  const npm = join(folder, "node_modules", "npm", "bin", "npm-cli.js");
  await installRuntime(architecture, folder, node, npm);

  const env = { ...process.env };
  const pathKey = Object.keys(env).find((key) => key.toLowerCase() === "path") ?? "Path";
  env[pathKey] = [folder, env[pathKey]].filter(Boolean).join(delimiter);

  if (args.length === 0) {
    const lock = await readFile(join(root, "package-lock.json"));
    const fingerprint = `${version}:${architecture}:${sha256(lock)}`;
    const stamp = join(runtime, "dependencies.txt");
    const dependenciesReady = await exists(join(root, "node_modules", "next", "dist", "bin", "next"));
    if (!dependenciesReady || !await exists(stamp) || await readFile(stamp, "utf8") !== fingerprint) {
      const result = await run(node, [npm, "ci"], env);
      if (result !== 0) return result;
      await writeFile(stamp, fingerprint);
    }
    try {
      await copyFile(join(root, ".env.example"), join(root, ".env.local"), constants.COPYFILE_EXCL);
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
    args = ["run", "dev"];
  }

  console.log(`Jurnal Aktivitas menggunakan Node.js ${version} dari folder .runtime.`);
  return run(node, [npm, ...args], env);
}

try {
  process.exitCode = await start(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
