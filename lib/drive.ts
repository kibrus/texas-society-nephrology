import "server-only";
import { createSign } from "node:crypto";
import { serverEnv } from "@/lib/env/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// Minimal Google Drive client, signed in as the website's service account.
// Everything goes under GOOGLE_DRIVE_FOLDER_ID, which must be in a shared drive
// (service accounts have no storage of their own).
//
// Each folder/file has a stable key. Its Drive id is reserved in `drive_files`
// before it is created, so retries and simultaneous webhooks can never create
// two copies, and people can rename or move things in Drive freely.

const API = "https://www.googleapis.com/drive/v3";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3";
const FOLDER = "application/vnd.google-apps.folder";
const TIMEOUT_MS = 15_000;

export const driveEnabled = Boolean(
  serverEnv.GOOGLE_SERVICE_ACCOUNT_KEY && serverEnv.GOOGLE_DRIVE_FOLDER_ID,
);

let cached: { token: string; expires: number } | null = null;

async function accessToken(): Promise<string> {
  if (cached && cached.expires > Date.now()) return cached.token;
  let key: { client_email: string; private_key: string };
  try {
    key = JSON.parse(serverEnv.GOOGLE_SERVICE_ACCOUNT_KEY ?? "");
  } catch {
    // Never include the value in the message.
    throw new Error("GOOGLE_SERVICE_ACCOUNT_KEY is not valid JSON");
  }
  const now = Math.floor(Date.now() / 1000);
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${part({ alg: "RS256", typ: "JWT" })}.${part({
    iss: key.client_email,
    scope: "https://www.googleapis.com/auth/drive",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(key.private_key, "base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${signature}`,
    }),
  });
  if (!res.ok) throw new Error(`Google sign-in failed (${res.status})`);
  const data = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: data.access_token, expires: Date.now() + (data.expires_in - 120) * 1000 };
  return cached.token;
}

async function call(url: string, init: RequestInit = {}): Promise<Response> {
  return fetch(url, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { ...init.headers, Authorization: `Bearer ${await accessToken()}` },
  });
}

async function fail(action: string, res: Response): Promise<never> {
  throw new Error(`Drive ${action} failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
}

// The Drive id reserved for this key. The first caller wins; others get its id.
async function reserveId(key: string): Promise<string> {
  const table = () => createSupabaseAdminClient().from("drive_files");
  const read = async () => {
    const { data, error } = await table().select("file_id").eq("key", key).maybeSingle();
    if (error) throw new Error(error.message);
    return data?.file_id;
  };
  const existing = await read();
  if (existing) return existing;

  const res = await call(`${API}/files/generateIds?count=1`);
  if (!res.ok) await fail("generateIds", res);
  const { ids } = (await res.json()) as { ids: string[] };
  const { error } = await table().insert({ key, file_id: ids[0] });
  if (error && error.code !== "23505") throw new Error(error.message);
  const id = await read();
  if (!id) throw new Error("Drive id could not be reserved");
  return id;
}

// Forget an id whose file was deleted in Drive, so a new one is made.
async function forget(key: string, id: string) {
  await createSupabaseAdminClient().from("drive_files").delete().eq("key", key).eq("file_id", id);
}

async function state(id: string): Promise<"ok" | "missing" | "trashed"> {
  const res = await call(`${API}/files/${id}?fields=id,trashed&supportsAllDrives=true`);
  if (res.status === 404) return "missing";
  if (!res.ok) await fail("lookup", res);
  return ((await res.json()) as { trashed?: boolean }).trashed ? "trashed" : "ok";
}

// Creates `key` if needed. `create` gets the reserved id; Drive answers 409 when
// that id already exists.
async function ensure(
  key: string,
  create: (id: string) => Promise<Response>,
): Promise<{ id: string; created: boolean }> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const id = await reserveId(key);
    const now = await state(id);
    if (now === "ok") return { id, created: false };
    if (now === "missing") {
      const res = await create(id);
      if (res.ok) return { id, created: true };
      if (res.status !== 409) await fail("create", res);
      if ((await state(id)) === "ok") return { id, created: false };
    }
    await forget(key, id); // deleted or in the trash: start again with a new id
  }
  throw new Error(`Drive could not create ${key}`);
}

// Walks/creates a folder path under the root folder and returns the last id.
export async function ensureFolder(path: string[]): Promise<string> {
  let parent = serverEnv.GOOGLE_DRIVE_FOLDER_ID as string;
  let key = `folder:${parent}`;
  for (const name of path) {
    key += `/${name}`;
    const parents = [parent];
    const folder = await ensure(key, (id) =>
      call(`${API}/files?supportsAllDrives=true`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, name, mimeType: FOLDER, parents }),
      }),
    );
    parent = folder.id;
  }
  return parent;
}

// Saves a file once. With `replace`, an existing file gets the new content
// (Drive keeps the older versions for a while).
export async function saveFile(file: {
  key: string;
  folder: string[];
  name: string;
  mimeType: string;
  content: Uint8Array;
  replace?: boolean;
}): Promise<void> {
  const parent = await ensureFolder(file.folder);
  const body = Buffer.from(file.content);
  const { id, created } = await ensure(file.key, (newId) => {
    const boundary = `tsn${Date.now()}`;
    const meta = JSON.stringify({ id: newId, name: file.name, parents: [parent] });
    return call(`${UPLOAD}/files?uploadType=multipart&supportsAllDrives=true`, {
      method: "POST",
      headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
      body: Buffer.concat([
        Buffer.from(
          `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n` +
            `--${boundary}\r\nContent-Type: ${file.mimeType}\r\n\r\n`,
        ),
        body,
        Buffer.from(`\r\n--${boundary}--`),
      ]),
    });
  });
  if (!created && file.replace) {
    const res = await call(`${UPLOAD}/files/${id}?uploadType=media&supportsAllDrives=true`, {
      method: "PATCH",
      headers: { "Content-Type": file.mimeType },
      body,
    });
    if (!res.ok) await fail("update", res);
  }
}
