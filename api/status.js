import {
  STATUS_BASE,
  authHeaders,
  extractVideo,
  readBody,
} from "./_nvidia.js";

export const config = { maxDuration: 60 };

// Polls the NVCF status endpoint once for a given reqId. Returns:
//   { status: "pending" }                       (still generating)
//   { status: "done", video: "<base64 mp4>" }   (ready)
export default async function handler(req, res) {
  const reqId = req.query.reqId;
  if (!reqId) return res.status(400).json({ error: "reqId is required" });

  try {
    const upstream = await fetch(STATUS_BASE + encodeURIComponent(reqId), {
      method: "GET",
      headers: authHeaders(),
    });

    if (upstream.status === 202) {
      return res.status(200).json({ status: "pending" });
    }

    const data = await readBody(upstream);

    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: `NVIDIA status error (${upstream.status})`,
        detail: data,
      });
    }

    // Some deployments report progress in the body even on 200.
    const state = (data.status || "").toLowerCase();
    if (state && ["pending", "running", "in-progress", "in_progress"].includes(state)) {
      return res
        .status(200)
        .json({ status: "pending", percent: data.percentComplete });
    }

    const video = await extractVideo(data);
    if (!video) {
      return res
        .status(502)
        .json({ error: "No video found in status response", detail: data });
    }
    return res.status(200).json({ status: "done", video });
  } catch (err) {
    return res.status(500).json({ error: String(err.message || err) });
  }
}
