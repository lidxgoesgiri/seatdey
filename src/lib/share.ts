// `/r#<fragment>` codec. The fragment never reaches the server, so a shared result carries no personal data to us.
import { ShareFragmentSchema, type ShareFragment } from "@/contracts";

export function encodeShare(fragment: ShareFragment): string {
  const bytes = new TextEncoder().encode(JSON.stringify(fragment));
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Returns null for anything that is not a valid v1 fragment (broken or hand-edited links). */
export function decodeShare(hash: string): ShareFragment | null {
  try {
    const b64 = hash.replace(/^#/, "").replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    const json = new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
    const parsed = ShareFragmentSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
