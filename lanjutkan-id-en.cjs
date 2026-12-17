const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawnSync } = require("node:child_process");

const root = __dirname;
const file = (name) => path.join(root, name);
const read = (name) => fs.readFileSync(file(name), "utf8");

function install() {
  const manifest = JSON.parse(read("package.json"));

  if (manifest.name !== "jurnal-aktivitas") {
    throw new Error(
      "Simpan lanjutkan-id-en.cjs sejajar dengan package.json Jurnal Aktivitas."
    );
  }

  const required = [
    "lib/language.ts",
    "lib/sample-en.ts",
    "app/language-actions.ts",
    "app/template.tsx",
  ];

  const alreadyInstalled =
    required.every((name) => fs.existsSync(file(name))) &&
    read("components/site-chrome.tsx").includes("action={setLanguage}") &&
    read("app/globals.css").includes("@keyframes content-enter");

  if (alreadyInstalled) {
    console.log("Pilihan ID/EN dan animasi sudah terpasang.");
    return;
  }

  if (!fs.existsSync(file("update-id-en.cjs"))) {
    throw new Error(
      "Simpan kode yang kamu lampirkan sebagai update-id-en.cjs di folder yang sama."
    );
  }

  const oldScript = read("update-id-en.cjs").replace(/\r\n/g, "\n");
  const homeStart = 'const home = "app/page.tsx";';
  const gridStart = 'const grid = "components/activity-grid.tsx";';
  const homeIndex = oldScript.indexOf(homeStart);
  const gridIndex = oldScript.indexOf(gridStart);

  if (homeIndex === -1 || gridIndex <= homeIndex) {
    throw new Error(
      "Pastikan update-id-en.cjs berisi kode lengkap yang kamu lampirkan."
    );
  }

  const home = read("app/page.tsx");
  const alreadyBilingual =
    home.includes('from "./language-actions"') &&
    home.includes("getLanguage()") &&
    home.includes("<Header language={language}");

  // Lewati bagian yang mengedit halaman depan jika sudah bilingual.
  const script = alreadyBilingual
    ? oldScript.slice(0, homeIndex) + oldScript.slice(gridIndex)
    : oldScript;

  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "jurnal-id-en-"));

  try {
    const entry = path.join(temp, "update.cjs");
    fs.writeFileSync(entry, script, "utf8");

    const result = spawnSync(process.execPath, [entry], {
      cwd: root,
      stdio: "inherit",
    });

    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

try {
  install();
} catch (error) {
  console.error("Pemasangan belum selesai:", error.message);
  process.exitCode = 1;
}