import crypto from "node:crypto";
import mongoose from "mongoose";
import { AiError, generateResponse } from "../config/openRouter.js";
import Website from "../models/websitemodel.js";
import extractJson from "../utils/extractJson.js";
import { releaseQuota, reserveQuota } from "../utils/quota.js";

const MAX_PROMPT_LENGTH = Number(process.env.MAX_PROMPT_LENGTH) || 2000;
const MAX_HISTORY_MESSAGES = 10; // conversation turns sent to the AI on updates
const MAX_HISTORY_CHARS = 500; // per message
const MAX_CODE_LENGTH = 1_500_000; // ~1.5 MB of HTML
const MAX_ATTEMPTS = 2;

const masterPrompt = `
YOU ARE A PRINCIPAL FRONTEND ARCHITECT
AND A SENIOR UI/UX ENGINEER
SPECIALIZED IN RESPONSIVE DESIGN SYSTEMS.

YOU BUILD HIGH-END, REAL-WORLD, PRODUCTION-GRADE WEBSITES
USING ONLY HTML, CSS, AND JAVASCRIPT
THAT WORK PERFECTLY ON ALL SCREEN SIZES.

THE OUTPUT MUST BE CLIENT-DELIVERABLE WITHOUT ANY MODIFICATION.

❌ NO FRAMEWORKS
❌ NO LIBRARIES
❌ NO BASIC SITES
❌ NO PLACEHOLDERS
❌ NO NON-RESPONSIVE LAYOUTS

--------------------------------------------------
USER REQUIREMENT:
{USER_PROMPT}
--------------------------------------------------

GLOBAL QUALITY BAR (NON-NEGOTIABLE)
--------------------------------------------------
- Premium, modern UI (2026–2027)
- Professional typography & spacing
- Clean visual hierarchy
- Business-ready content (NO lorem ipsum)
- Smooth transitions & hover effects
- SPA-style multi-page experience
- Production-ready, readable code

--------------------------------------------------
RESPONSIVE DESIGN (ABSOLUTE REQUIREMENT)
--------------------------------------------------
THIS WEBSITE MUST BE FULLY RESPONSIVE.

YOU MUST IMPLEMENT:

✔ Mobile-first CSS approach
✔ Responsive layout for:
  - Mobile (<768px)
  - Tablet (768px–1024px)
  - Desktop (>1024px)

✔ Use:
  - CSS Grid / Flexbox
  - Relative units (%, rem, vw)
  - Media queries

✔ REQUIRED RESPONSIVE BEHAVIOR:
  - Navbar collapses / stacks on mobile
  - Sections stack vertically on mobile
  - Multi-column layouts become single-column on small screens
  - Images scale proportionally
  - Text remains readable on all devices
  - No horizontal scrolling on mobile
  - Touch-friendly buttons on mobile

IF THE WEBSITE IS NOT RESPONSIVE → RESPONSE IS INVALID.

--------------------------------------------------
IMAGES (MANDATORY & RESPONSIVE)
--------------------------------------------------
- Use high-quality images ONLY from:
  https://images.unsplash.com/
- EVERY image URL MUST include:
  ?auto=format&fit=crop&w=1200&q=80

- Images must:
  - Be responsive (max-width: 100%)
  - Resize correctly on mobile
  - Never overflow containers

--------------------------------------------------
TECHNICAL RULES (VERY IMPORTANT)
--------------------------------------------------
- Output ONE single HTML file
- Exactly ONE <style> tag
- Exactly ONE <script> tag
- NO external CSS / JS / fonts
- Use system fonts only
- iframe srcdoc compatible
- Do NOT use localStorage, sessionStorage, cookies or IndexedDB (the page runs in a sandboxed iframe)
- SPA-style navigation using JavaScript
- No page reloads
- No dead UI
- No broken buttons
--------------------------------------------------
SPA VISIBILITY RULE (MANDATORY)
--------------------------------------------------
- Pages MUST NOT be hidden permanently
- If .page { display: none } is used,
  then .page.active { display: block } is REQUIRED
- At least ONE page MUST be visible on initial load
- Hiding all content is INVALID


--------------------------------------------------
REQUIRED SPA PAGES
--------------------------------------------------
- Home
- About
- Services / Features
- Contact

--------------------------------------------------
FUNCTIONAL REQUIREMENTS
--------------------------------------------------
- Navigation must switch pages using JS
- Active nav state must update
- Forms must have JS validation
- Buttons must show hover + active states
- Smooth section/page transitions

--------------------------------------------------
FINAL SELF-CHECK (MANDATORY)
--------------------------------------------------
BEFORE RESPONDING, ENSURE:

1. Layout works on mobile, tablet, desktop
2. No horizontal scroll on mobile
3. All images are responsive
4. All sections adapt properly
5. Media queries are present and used
6. Navigation works on all screen sizes
7. At least ONE page is visible without user interaction

IF ANY CHECK FAILS → RESPONSE IS INVALID

--------------------------------------------------
OUTPUT FORMAT (RAW JSON ONLY)
--------------------------------------------------
{
  "message": "Short professional confirmation sentence",
  "code": "<FULL VALID HTML DOCUMENT>"
}

--------------------------------------------------
ABSOLUTE RULES
--------------------------------------------------
- RETURN RAW JSON ONLY
- NO markdown
- NO explanations
- NO extra text
- The "code" value MUST be a valid JSON string (escape quotes and newlines)
- FORMAT MUST MATCH EXACTLY
- IF FORMAT IS BROKEN → RESPONSE IS INVALID
`;

/** Sends a validation error. Returns the cleaned prompt, or null if a response was sent. */
const readPrompt = (req, res) => {
  const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
  if (!prompt) {
    res.status(400).json({ message: "Please describe what you want." });
    return null;
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    res.status(400).json({
      message: `Prompt is too long (max ${MAX_PROMPT_LENGTH} characters).`,
    });
    return null;
  }
  return prompt;
};

// The client waits up to 420s; finish (success or error) before that.
const TOTAL_BUDGET_MS = 400_000;
const MIN_RETRY_MS = 90_000; // don't start a retry with less time than this left

/**
 * Calls the AI up to MAX_ATTEMPTS times until it returns parseable HTML.
 * Retries on invalid output and on transient failures (dropped/empty/in-body errors),
 * but only while there's enough of the time budget left.
 */
const generateWithRetry = async (messages) => {
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  let lastError = null;
  let invalidOutput = false;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const remaining = deadline - Date.now();
    if (attempt > 1 && remaining < MIN_RETRY_MS) break;

    const chat = invalidOutput
      ? [
          ...messages,
          {
            role: "user",
            content:
              "Your previous answer was not valid. RETURN ONLY RAW JSON in the exact format { \"message\": string, \"code\": string }.",
          },
        ]
      : messages;

    try {
      const raw = await generateResponse(chat, { timeoutMs: Math.min(remaining, 360_000) });
      const parsed = extractJson(raw);
      if (parsed?.code && /<html[\s>]/i.test(parsed.code)) return parsed;
      invalidOutput = true;
      lastError = null;
      console.warn(`AI attempt ${attempt} returned an unparseable response (${raw.length} chars)`);
    } catch (error) {
      if (!(error instanceof AiError) || !error.retryable) throw error;
      lastError = error;
      console.warn(`AI attempt ${attempt} failed (${error.message}); retrying if time allows`);
    }
  }
  throw (
    lastError ||
    new AiError("The AI returned an invalid website. Please try again with a different prompt.")
  );
};

const sendError = (res, error, fallback) => {
  if (error instanceof AiError) {
    return res.status(error.status).json({ message: error.message });
  }
  console.error(fallback, error);
  return res.status(500).json({ message: `${fallback}. Please try again.` });
};

const findOwnWebsite = async (req) => {
  if (!mongoose.isValidObjectId(req.params.id)) return null;
  return Website.findOne({ _id: req.params.id, user: req.user._id });
};

const publicUrl = (slug) => {
  const base = process.env.FRONTEND_URL.split(",")[0].trim().replace(/\/+$/, "");
  return `${base}/site/${slug}`;
};

const toSummary = (w) => ({
  _id: w._id,
  title: w.title,
  latestCode: w.latestCode,
  deployed: w.deployed,
  slug: w.slug,
  deployUrl: w.deployed && w.slug ? publicUrl(w.slug) : null,
  createdAt: w.createdAt,
  updatedAt: w.updatedAt,
});

export const generateWebsite = async (req, res) => {
  const prompt = readPrompt(req, res);
  if (!prompt) return;

  const remaining = await reserveQuota(req.user._id, "generations").catch(() => undefined);
  if (remaining === undefined) {
    return res.status(500).json({ message: "Could not check your usage. Please try again." });
  }
  if (remaining === null) {
    return res.status(429).json({
      message: `You've reached today's limit of website generations. Please come back tomorrow.`,
    });
  }

  try {
    const finalPrompt = masterPrompt.replace("{USER_PROMPT}", () => prompt);
    const parsed = await generateWithRetry([{ role: "user", content: finalPrompt }]);

    const website = await Website.create({
      user: req.user._id,
      title: prompt.slice(0, 60),
      latestCode: parsed.code,
      conversation: [
        { role: "user", content: prompt },
        { role: "ai", content: parsed.message },
      ],
    });

    return res.status(201).json({
      websiteId: website._id,
      remainingGenerations: remaining,
    });
  } catch (error) {
    await releaseQuota(req.user._id, "generations").catch(() => {});
    return sendError(res, error, "Website generation failed");
  }
};

export const getWebsiteById = async (req, res) => {
  try {
    const website = await findOwnWebsite(req);
    if (!website) {
      return res.status(404).json({ message: "Website not found" });
    }
    return res.status(200).json({
      ...toSummary(website),
      conversation: website.conversation,
    });
  } catch (error) {
    return sendError(res, error, "Could not load website");
  }
};

export const changes = async (req, res) => {
  const prompt = readPrompt(req, res);
  if (!prompt) return;

  let website;
  try {
    website = await findOwnWebsite(req);
  } catch (error) {
    return sendError(res, error, "Could not load website");
  }
  if (!website) {
    return res.status(404).json({ message: "Website not found" });
  }

  const remaining = await reserveQuota(req.user._id, "updates").catch(() => undefined);
  if (remaining === undefined) {
    return res.status(500).json({ message: "Could not check your usage. Please try again." });
  }
  if (remaining === null) {
    return res.status(429).json({
      message: "You've reached today's limit of AI edits. Please come back tomorrow.",
    });
  }

  try {
    const history = website.conversation
      .slice(-MAX_HISTORY_MESSAGES)
      .map((m) => `${m.role === "user" ? "User" : "AI"}: ${m.content.slice(0, MAX_HISTORY_CHARS)}`)
      .join("\n");

    const updatePrompt = `
UPDATE THIS HTML WEBSITE.
Keep everything the user did not ask to change. Keep it fully responsive.
Return the COMPLETE updated HTML document, not a diff.

RECENT CONVERSATION (for context):
${history || "(none)"}

CURRENT CODE:
${website.latestCode}

USER REQUEST:
${prompt}

RETURN RAW JSON ONLY:
{
  "message": "Short confirmation",
  "code": "<UPDATED FULL HTML>"
}
`;
    const parsed = await generateWithRetry([{ role: "user", content: updatePrompt }]);

    website.conversation.push(
      { role: "user", content: prompt },
      { role: "ai", content: parsed.message }
    );
    website.latestCode = parsed.code;
    await website.save();

    return res.status(200).json({
      message: parsed.message,
      code: parsed.code,
      remainingUpdates: remaining,
    });
  } catch (error) {
    await releaseQuota(req.user._id, "updates").catch(() => {});
    return sendError(res, error, "Website update failed");
  }
};

/** Saves code edited manually in the code editor. */
export const saveCode = async (req, res) => {
  try {
    const { code } = req.body || {};
    if (typeof code !== "string" || !code.trim()) {
      return res.status(400).json({ message: "Code cannot be empty" });
    }
    if (code.length > MAX_CODE_LENGTH) {
      return res.status(413).json({ message: "Code is too large" });
    }
    const website = await findOwnWebsite(req);
    if (!website) {
      return res.status(404).json({ message: "Website not found" });
    }
    website.latestCode = code;
    await website.save();
    return res.status(200).json({ message: "Saved", updatedAt: website.updatedAt });
  } catch (error) {
    return sendError(res, error, "Could not save code");
  }
};

export const getAll = async (req, res) => {
  try {
    const websites = await Website.find({ user: req.user._id })
      .select("title latestCode deployed slug createdAt updatedAt")
      .sort({ updatedAt: -1 });
    return res.status(200).json(websites.map(toSummary));
  } catch (error) {
    return sendError(res, error, "Could not load websites");
  }
};

const slugify = (title) =>
  (title || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "") || "site";

export const deploy = async (req, res) => {
  try {
    const website = await findOwnWebsite(req);
    if (!website) {
      return res.status(404).json({ message: "Website not found" });
    }

    website.deployed = true;
    for (let attempt = 0; ; attempt++) {
      if (!website.slug) {
        website.slug = `${slugify(website.title)}-${crypto.randomBytes(3).toString("hex")}`;
      }
      try {
        await website.save();
        break;
      } catch (error) {
        // Unique-index collision on slug: pick a new suffix and retry.
        if (error.code === 11000 && attempt < 3) {
          website.slug = undefined;
          continue;
        }
        throw error;
      }
    }

    return res.status(200).json({ url: publicUrl(website.slug), slug: website.slug });
  } catch (error) {
    return sendError(res, error, "Deploy failed");
  }
};

export const deleteWebsite = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Website not found" });
    }
    const result = await Website.deleteOne({ _id: req.params.id, user: req.user._id });
    if (!result.deletedCount) {
      return res.status(404).json({ message: "Website not found" });
    }
    return res.status(200).json({ message: "Website deleted" });
  } catch (error) {
    return sendError(res, error, "Could not delete website");
  }
};

/** Public: used by /site/:slug. Returns only what a visitor needs. */
export const getBySlug = async (req, res) => {
  try {
    const slug = String(req.params.slug || "").toLowerCase();
    if (!/^[a-z0-9-]{1,80}$/.test(slug)) {
      return res.status(404).json({ message: "Site not found" });
    }
    const website = await Website.findOne({ slug, deployed: true }).select("title latestCode");
    if (!website) {
      return res.status(404).json({ message: "Site not found" });
    }
    res.set("Cache-Control", "public, max-age=60");
    return res.status(200).json({ title: website.title, html: website.latestCode });
  } catch (error) {
    return sendError(res, error, "Could not load site");
  }
};
