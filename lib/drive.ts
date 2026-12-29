import "server-only";
import { randomUUID } from "node:crypto";
import { supportedImages, type DriveImage } from "./model";

const api = "https://www.googleapis.com/drive/v3";
const uploadApi = "https://www.googleapis.com/upload/drive/v3";
const folderMime = "application/vnd.google-apps.folder";

const oauthErrorCodes = new Set([
  "invalid_client",
  "invalid_grant",
  "invalid_request",
  "unauthorized_client",
  "unsupported_grant_type",
]);

export const driveIdPattern = /^[\w-]{1,200}$/;

type Entry = DriveImage & { parents?: string[]; trashed?: boolean };
type AccessToken = { value: string; expires: number };

type OAuthResponse = {
  error?: string;
  access_token?: string;
  expires_in?: number;
};

let cachedToken: AccessToken | undefined;
let refreshing: Promise<AccessToken> | undefined;

function rootFolder() {
  const root = process.env.GOOGLE_DRIVE_FOLDER_ID;

  if (!root || !driveIdPattern.test(root)) {
    throw new Error("ID folder Google Drive belum diatur.");
  }

  return root;
}

async function refreshToken(): Promise<AccessToken> {
  const credentials = {
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID?.trim(),
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET?.trim(),
    GOOGLE_REFRESH_TOKEN: process.env.GOOGLE_REFRESH_TOKEN?.trim(),
  };

  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN } =
    credentials;

  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) {
    const missing = Object.entries(credentials)
      .filter(([, value]) => !value)
      .map(([name]) => name);

    console.error("[drive] OAuth configuration missing", { missing });
    throw new Error("Koneksi Google Drive belum diatur.");
  }

  let response: Response;

  try {
    response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        refresh_token: GOOGLE_REFRESH_TOKEN,
        grant_type: "refresh_token",
      }),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  } catch (error) {
    console.error("[drive] OAuth request failed", {
      timedOut: error instanceof Error && error.name === "TimeoutError",
    });
    throw new Error("Endpoint OAuth Google tidak dapat dihubungi.");
  }

  const data = (await response.json().catch(() => null)) as OAuthResponse | null;

  if (!response.ok) {
    const code = data?.error;

    console.error("[drive] OAuth rejected refresh token request", {
      status: response.status,
      code: code && oauthErrorCodes.has(code) ? code : "unknown",
    });
    throw new Error("Google Drive menolak token. Periksa konfigurasi OAuth.");
  }

  const token = data?.access_token;
  const expiresIn = data?.expires_in;

  if (
    typeof token !== "string" ||
    !token ||
    typeof expiresIn !== "number" ||
    !Number.isFinite(expiresIn) ||
    expiresIn <= 0
  ) {
    console.error("[drive] Invalid OAuth token response");
    throw new Error("Respons token Google Drive tidak lengkap.");
  }

  return {
    value: token,
    expires: Date.now() + expiresIn * 1000,
  };
}

async function driveRequest(url: string, init?: RequestInit) {
  if (!cachedToken || cachedToken.expires < Date.now() + 60_000) {
    refreshing ??= refreshToken().finally(() => {
      refreshing = undefined;
    });

    cachedToken = await refreshing;
  }

  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${cachedToken.value}`);

  let response: Response;

  try {
    response = await fetch(url, {
      ...init,
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    console.error("[drive] Drive API request failed", {
      method: init?.method ?? "GET",
      timedOut: error instanceof Error && error.name === "TimeoutError",
    });
    throw new Error("Google Drive API tidak dapat dihubungi.");
  }

  if (response.status === 401) {
    cachedToken = undefined;
  }

  return response;
}

export function isSupportedMime(mime: string): boolean {
  return supportedImages.some((value) => mime === value);
}

export async function listDriveImages(): Promise<DriveImage[]> {
  const folders = [{ id: rootFolder(), name: "" }];
  const images: DriveImage[] = [];

  for (const folder of folders) {
    let pageToken: string | undefined;

    do {
      const query = new URLSearchParams({
        q: `'${folder.id}' in parents and trashed = false and (mimeType contains 'image/' or mimeType = '${folderMime}')`,
        fields: "nextPageToken,files(id,name,mimeType)",
        pageSize: "100",
        orderBy: "name",
      });

      if (pageToken) {
        query.set("pageToken", pageToken);
      }

      const response = await driveRequest(`${api}/files?${query}`);

      if (!response.ok) {
        throw new Error("Folder aktivitas gagal dibaca dari Google Drive.");
      }

      const data = (await response.json()) as {
        files: Entry[];
        nextPageToken?: string;
      };

      for (const entry of data.files) {
        if (entry.mimeType === folderMime) {
          folders.push({
            id: entry.id,
            name: [folder.name, entry.name].filter(Boolean).join(" / "),
          });
        } else if (isSupportedMime(entry.mimeType)) {
          images.push({ ...entry, folder: folder.name });
        }
      }

      pageToken = data.nextPageToken;
    } while (pageToken);
  }

  return images;
}

export async function getDriveImage(
  id: string,
  knownFolders = new Map<string, boolean>(),
  requireManaged = false,
): Promise<DriveImage | null> {
  if (!driveIdPattern.test(id)) {
    return null;
  }

  const root = rootFolder();

  async function entry(fileId: string): Promise<Entry | null> {
    const response = await driveRequest(
      `${api}/files/${fileId}?fields=id,name,mimeType,parents,trashed`,
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error("Foto gagal diperiksa di Google Drive.");
    }

    return response.json();
  }

  async function isInside(folderId: string): Promise<boolean> {
    if (folderId === root) {
      return true;
    }

    const known = knownFolders.get(folderId);

    if (known !== undefined) {
      return known;
    }

    const folder = await entry(folderId);
    const found =
      folder?.mimeType === folderMime &&
      !folder.trashed &&
      !!folder.parents?.[0] &&
      (await isInside(folder.parents[0]));

    knownFolders.set(folderId, found);
    return found;
  }

  const file = await entry(id);

  if (!file || file.trashed) {
    return null;
  }

  if (
    !isSupportedMime(file.mimeType) ||
    !file.parents?.[0] ||
    !(await isInside(file.parents[0]))
  ) {
    if (requireManaged) {
      throw new Error("Foto berada di luar folder aktivitas.");
    }

    return null;
  }

  return { id: file.id, name: file.name, mimeType: file.mimeType };
}

export async function trashDriveImage(
  id: string,
  knownFolders: Map<string, boolean>,
) {
  if (!(await getDriveImage(id, knownFolders, true))) {
    return;
  }

  const response = await driveRequest(`${api}/files/${id}?fields=trashed`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trashed: true }),
  });

  if (!response.ok) {
    throw new Error("Foto gagal dipindahkan ke Sampah Google Drive.");
  }
}

export function imageMime(bytes: Buffer): string | null {
  if (bytes.length < 12) {
    return null;
  }

  if (bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) {
    return "image/jpeg";
  }

  if (
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    return "image/png";
  }

  if (/^GIF8[79]a$/.test(bytes.toString("ascii", 0, 6))) {
    return "image/gif";
  }

  if (
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  if (
    bytes.toString("ascii", 4, 8) === "ftyp" &&
    /^(avif|avis)$/.test(bytes.toString("ascii", 8, 12))
  ) {
    return "image/avif";
  }

  return null;
}

export async function uploadDriveImage(
  bytes: Buffer,
  name: string,
  mimeType: string,
): Promise<DriveImage> {
  const boundary = randomUUID();
  const metadata = { name, mimeType, parents: [rootFolder()] };
  const body = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`,
    `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
    new Uint8Array(bytes),
    `\r\n--${boundary}--\r\n`,
  ]);

  const response = await driveRequest(
    `${uploadApi}/files?uploadType=multipart&fields=id,name,mimeType`,
    {
      method: "POST",
      headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
      body,
    },
  );

  if (!response.ok) {
    throw new Error("Foto gagal diunggah ke Google Drive.");
  }

  return response.json();
}

export async function driveImageResponse(id: string) {
  const upstream = await driveRequest(`${api}/files/${id}?alt=media`);
  const mime = upstream.headers.get("content-type")?.split(";")[0] ?? "";
  const supportedMime = isSupportedMime(mime);

  if (!upstream.ok || !upstream.body || !supportedMime) {
    console.error("[drive] Invalid image response from Google Drive", {
      status: upstream.status,
      hasBody: Boolean(upstream.body),
      supportedMime,
    });

    await upstream.body?.cancel();
    return new Response(null, {
      status: upstream.status === 404 ? 404 : 502,
    });
  }

  return new Response(upstream.body, {
    headers: {
      "Content-Type": mime,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}