import { createHash, randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";

const envFile = ".env.local";
const driveApi = "https://www.googleapis.com/drive/v3/files";
const folderMime = "application/vnd.google-apps.folder";

async function localAuthorization(clientId) {
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const controller = new AbortController();
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const redirectUri = `http://127.0.0.1:${server.address().port}/callback`;
  const authorization = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorization.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/drive",
    access_type: "offline",
    prompt: "consent",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();

  try {
    const code = await new Promise((resolve, reject) => {
      const deadline = setTimeout(() => controller.abort(), 5 * 60_000);
      const abort = () => reject(new Error("Waktu otorisasi habis. Jalankan kembali perintah."));
      controller.signal.addEventListener("abort", abort, { once: true });
      server.on("request", (request, response) => {
        const url = new URL(request.url, redirectUri);
        const code = url.searchParams.get("code");
        if (url.pathname !== "/callback" || url.searchParams.get("state") !== state) {
          response.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" }).end("Callback tidak valid.");
          return;
        }
        clearTimeout(deadline);
        controller.signal.removeEventListener("abort", abort);
        response.writeHead(code ? 200 : 400, { "Content-Type": "text/plain; charset=utf-8" })
          .end(code ? "Izin diterima. Kembali ke terminal untuk melihat hasil pengaturan." : "Otorisasi dibatalkan.");
        if (code) resolve(code);
        else reject(new Error("Otorisasi Google dibatalkan."));
      });
      console.log("Buka URL berikut di browser komputer ini untuk menghubungkan Google Drive:");
      console.log(authorization.href);
    });
    return { code, redirectUri, verifier };
  } finally {
    server.close();
  }
}

async function connect() {
  process.loadEnvFile(envFile);
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: secret, GOOGLE_DRIVE_FOLDER_ID: folderId } = process.env;
  if (!clientId || !secret) throw new Error("Isi GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET terlebih dahulu.");
  if (folderId && !/^[\w-]{1,200}$/.test(folderId)) throw new Error("ID folder Google Drive tidak valid.");

  const { code, redirectUri, verifier } = await localAuthorization(clientId);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      code, client_id: clientId, client_secret: secret, redirect_uri: redirectUri,
      code_verifier: verifier, grant_type: "authorization_code",
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error("Pertukaran kode Google gagal. Periksa tipe OAuth Desktop dan akses akun.");
  const tokens = await response.json();
  if (!tokens.refresh_token) throw new Error("Google tidak mengirim refresh token.");

  const headers = { Authorization: `Bearer ${tokens.access_token}` };
  let folder;
  if (folderId) {
    const result = await fetch(`${driveApi}/${folderId}?fields=id,name,mimeType,trashed,capabilities(canAddChildren)`, { headers });
    if (!result.ok) throw new Error("Folder Google Drive tidak dapat diakses. Periksa ID dan akun Google.");
    folder = await result.json();
    if (folder.mimeType !== folderMime || folder.trashed || !folder.capabilities?.canAddChildren) {
      throw new Error("Pilih folder aktif yang bisa ditambahkan file oleh akun Google ini.");
    }
  } else {
    const query = new URLSearchParams({
      q: `'root' in parents and name = 'aktivitas' and mimeType = '${folderMime}' and trashed = false`,
      fields: "nextPageToken,files(id,name)",
      pageSize: "2",
    });
    const result = await fetch(`${driveApi}?${query}`, { headers });
    if (!result.ok) throw new Error("Drive API belum aktif atau folder gagal dibaca.");
    const data = await result.json();
    if (data.files.length > 1 || data.nextPageToken) {
      throw new Error("Ada beberapa folder bernama aktivitas. Isi GOOGLE_DRIVE_FOLDER_ID dengan ID folder pilihan.");
    }
    folder = data.files[0];
    if (!folder) {
      const created = await fetch(`${driveApi}?fields=id,name`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ name: "aktivitas", mimeType: folderMime }),
      });
      if (!created.ok) throw new Error("Folder aktivitas gagal dibuat.");
      folder = await created.json();
    }
  }

  const existing = await readFile(envFile, "utf8");
  const env = existing.split(/\r?\n/).filter((line) => !/^\s*(?:export\s+)?GOOGLE_(REFRESH_TOKEN|DRIVE_FOLDER_ID)\s*=/.test(line));
  env.push(`GOOGLE_REFRESH_TOKEN=${JSON.stringify(tokens.refresh_token)}`, `GOOGLE_DRIVE_FOLDER_ID=${JSON.stringify(folder.id)}`, "");
  await writeFile(envFile, env.join("\n"), { mode: 0o600 });
  console.log(`Folder "${folder.name}" terhubung. Konfigurasi disimpan ke .env.local.`);
}

try { await connect(); }
catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
