import {
  INVOKE_URL,
  authHeaders,
  extractVideo,
  readBody,
} from "./_nvidia.js";

export const config = { maxDuration: 60 };

// Kicks off a video generation. Returns either:
//   { status: "done", video: "<base64 mp4>" }   (fast / synchronous responses)
//   { status: "pending", reqId: "<id>" }          (async — browser then polls /api/status)
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  body = body || {};

  const prompt = (body.prompt || "").trim();
  if (!prompt) return res.status(400).json({ error: "A prompt is required" });

  // Only forward fields the user actually set, so we don't override model defaults.
  const payload = { prompt };
  if (body.seed !== undefined && body.seed !== "" && body.seed !== null)
    payload.seed = Number(body.seed);
  if (body.resolution) payload.resolution = body.resolution;
  if (body.num_output_frames)
    payload.num_output_frames = Number(body.num_output_frames);
  if (body.fps) payload.fps = Number(body.fps);
  if (body.negative_prompt) payload.negative_prompt = body.negative_prompt;
  if (body.image) payload.image = body.image;

  try {
    const upstream = await fetch(INVOKE_URL, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });

    // Async path: NVCF accepted the job and we poll for the result.
    if (upstream.status === 202) {
      const reqId =
        upstream.headers.get("nvcf-reqid") ||
        upstream.headers.get("NVCF-REQID");
      const data = await readBody(upstream);
      const id = reqId || data.reqId || data.requestId;
      if (!id) {
        return res
          .status(502)
          .json({ error: "Upstream returned 202 but no request id", data });
      }
      return res.status(200).json({ status: "pending", reqId: id });
    }

    const data = await readBody(upstream);

    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: `NVIDIA API error (${upstream.status})`,
        detail: data,
      });
    }

    const video = await extractVideo(data);
    if (!video) {
      return res
        .status(502)
        .json({ error: "No video found in response", detail: data });
    }
    return res.status(200).json({ status: "done", video });
  } catch (err) {
    return res.status(500).json({ error: String(err.message || err) });
  }
}
