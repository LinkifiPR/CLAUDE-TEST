# Cosmos3 Nano — Text-to-Video Web App

A minimal web app to test NVIDIA's free [Cosmos3 Nano](https://build.nvidia.com/nvidia/cosmos3-nano/modelcard)
text-to-video endpoint. Type a prompt → generate a physics-aware video → watch and download it.

## How it works

- **`index.html`** — single-page UI (prompt + a few controls, video player, download).
- **`api/generate.js`** — serverless function that submits the job to NVIDIA. Your API
  key lives here, server-side, and is never exposed to the browser.
- **`api/status.js`** — serverless function the browser polls while the video renders
  (NVIDIA's video endpoint is async: it returns a request id, then you poll for the result).

## Deploy on Vercel

1. Push this repo (already done on your branch) and import it at [vercel.com/new](https://vercel.com/new).
2. Add **Environment Variables** in the Vercel project settings:

   | Name | Required | Notes |
   |------|----------|-------|
   | `NVIDIA_API_KEY` | ✅ | Your `nvapi-...` key from [build.nvidia.com](https://build.nvidia.com) (click **Get API Key** on the model card). |
   | `NVIDIA_INVOKE_URL` | ⚠️ maybe | The model's invocation URL. A default is baked in, but NVIDIA currently doesn't always surface the exact hosted path for cosmos3-nano. If generation 404s, grab the real URL from the model card's code sample and set it here. |
   | `NVIDIA_STATUS_URL` | optional | NVCF status-polling base. Defaults to `https://api.nvcf.nvidia.com/v2/nvcf/exec/status/`. |

3. Redeploy. Open the site, enter a prompt, hit **Generate**.

## Local dev

```bash
npm i -g vercel
vercel dev        # then set the env vars when prompted, or use a .env file
```

## Notes

- Video generation can take a minute or two; the UI polls until the MP4 is ready.
- The endpoint returns an MP4 as base64 (`b64_video`); the browser turns it into a
  playable/downloadable blob.
- If you see a 404 from NVIDIA, it's almost always `NVIDIA_INVOKE_URL` — see the table above.
