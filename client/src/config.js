// Base URL of the Express API, e.g. https://webgenai-api.onrender.com (no trailing slash).
// Set it to an empty string to call the API on the same origin (Vercel /api proxy, see DEPLOY.md).
export const serverUrl = (import.meta.env.VITE_SERVER_URL ?? "http://localhost:8000").replace(/\/+$/, "");

// Sandbox for AI-generated HTML: scripts and forms only. Never combine allow-scripts with
// allow-same-origin, which would let the generated page escape the sandbox.
export const PREVIEW_SANDBOX = "allow-scripts allow-forms";

export const MAX_PROMPT_LENGTH = 2000;
