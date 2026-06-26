// Shared helpers for talking to the NVIDIA Cosmos3 Nano hosted API.
// Files prefixed with "_" are NOT treated as routes by Vercel.

// The model-invocation endpoint. NVIDIA's model card currently doesn't surface
// the exact hosted path for cosmos3-nano, so this is overridable via env var.
// Grab the real URL from the "Get API Key" / code sample on the model card and
// set NVIDIA_INVOKE_URL in your Vercel project if this default 404s.
export const INVOKE_URL =
  process.env.NVIDIA_INVOKE_URL ||
  "https://ai.api.nvidia.com/v1/cosmos/nvidia/cosmos3-nano";

// NVCF async status-polling endpoint. The reqId gets appended.
export const STATUS_BASE =
  process.env.NVIDIA_STATUS_URL ||
  "https://api.nvcf.nvidia.com/v2/nvcf/exec/status/";

export function apiKey() {
  const key = process.env.NVIDIA_API_KEY;
  if (!key) throw new Error("NVIDIA_API_KEY env var is not set");
  return key;
}

export function authHeaders() {
  return {
    Authorization: `Bearer ${apiKey()}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

// Pull a base64 MP4 string out of whatever shape NVIDIA / NVCF hands back.
// Handles inline results, the NVCF `response` wrapper, and large-result
// presigned download URLs (responseReference).
export async function extractVideo(data) {
  if (!data) return null;

  // NVCF wraps the actual model output in a `response` field when fulfilled.
  if (data.response && typeof data.response === "object") {
    data = data.response;
  }

  // Large results aren't inlined — they come back as a presigned URL.
  const ref = data.responseReference || data.responseUrl;
  if (ref && !data.b64_video) {
    const r = await fetch(ref);
    const text = await r.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = { b64_video: text };
    }
  }

  return (
    data.b64_video ||
    data.video ||
    (Array.isArray(data.artifacts) && data.artifacts[0]?.base64) ||
    null
  );
}

// Parse a fetch Response body as JSON, tolerating non-JSON content types.
export async function readBody(resp) {
  const text = await resp.text();
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}
