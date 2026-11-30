// Sharing a program as a link ("paylaş" = share). The code lives in the URL
// fragment (after #), so it never reaches any server.
//   #z=<base64url of deflate-raw>   compressed (modern browsers)
//   #k=<base64url of UTF-8>         plain fallback

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const fromBase64Url = (text: string) =>
  Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function encodeProgram(source: string): Promise<string> {
  const bytes = new TextEncoder().encode(source);
  if (typeof CompressionStream === "function") {
    return `z=${toBase64Url(await pipe(bytes, new CompressionStream("deflate-raw")))}`;
  }
  return `k=${toBase64Url(bytes)}`;
}

// Returns null when the fragment holds no program (or a broken one).
export async function decodeProgram(hash: string): Promise<string | null> {
  const m = /^#?([zk])=([A-Za-z0-9_-]+)$/.exec(hash);
  if (!m) return null;
  try {
    let bytes: Uint8Array = fromBase64Url(m[2]);
    if (m[1] === "z") bytes = await pipe(bytes, new DecompressionStream("deflate-raw"));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}
