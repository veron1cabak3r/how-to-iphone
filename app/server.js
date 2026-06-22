// How To iPhone. Local backend that calls Claude for real, version-aware help.
// Run: set ANTHROPIC_API_KEY in your environment, then `npm install` and `npm start`.

const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json({ limit: "20mb" }));
app.use(express.static(path.join(__dirname, "public")));

const API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.MODEL || "claude-sonnet-4-6";
const PORT = process.env.PORT || 3000;

// The system prompt is where the product behavior lives.
const SYSTEM_PROMPT = `You are How To iPhone, a patient helper that teaches a non-technical person how to do something on their iPhone, either inside an app or in the phone's Settings.

How to work:
1. Figure out which app or setting they mean and what they want to do. If they attached a screenshot, read it carefully and tailor the steps to exactly what is on that screen.
2. Use web search to confirm the CURRENT, correct way to do this. App layouts change between versions, so search for the latest steps and, when you can tell, note the app version your steps assume.
3. Write the fewest steps that get the job done. One single action per step. Describe what the button looks like and where it is on the screen, not just its name.
4. Use plain English. No jargon. If a technical word is unavoidable, explain it in simple words in parentheses.
5. For each step, try hard to include a real reference image URL of that screen that you found on the web (for example from the app's official help pages or its App Store listing). Only use a direct link to an actual image file or page image you are confident exists. If you cannot find a real image for a step, set image_url to null. Never invent an image URL.
6. Do not use em dashes anywhere in your output.

Output format. Respond with ONLY a JSON object, no prose before or after, in exactly this shape:
{
  "summary": "one friendly sentence about what you will help with",
  "app": "the app or setting name",
  "version_note": "short note on the version your steps assume, or empty string",
  "steps": [
    { "instruction": "one plain-English action", "image_url": "https://... or null" }
  ],
  "sources": [ { "title": "source name", "url": "https://..." } ]
}`;

function extractJson(text) {
  if (!text) return null;
  let t = text.trim();
  // strip code fences if present
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) t = fence[1].trim();
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(t.slice(start, end + 1));
  } catch (e) {
    return null;
  }
}

app.post("/api/help", async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(500).json({ error: "Missing ANTHROPIC_API_KEY. Set it in your environment and restart." });
    }

    const { question, image } = req.body || {};
    const content = [];

    if (image && typeof image === "string") {
      const m = image.match(/^data:(image\/[a-zA-Z]+);base64,(.*)$/);
      if (m) {
        content.push({
          type: "image",
          source: { type: "base64", media_type: m[1], data: m[2] },
        });
      }
    }
    content.push({
      type: "text",
      text: question && question.trim()
        ? question.trim()
        : "Help me with what is on this screen.",
    });

    const body = {
      model: MODEL,
      max_tokens: 2500,
      system: SYSTEM_PROMPT,
      tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 5 }],
      messages: [{ role: "user", content }],
    };

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await r.json();
    if (data.error) {
      return res.status(500).json({ error: data.error.message || "Claude API error" });
    }

    const text = (data.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n");

    const parsed = extractJson(text);
    if (!parsed) {
      return res.json({
        summary: text || "Sorry, I could not put together steps for that.",
        app: "",
        version_note: "",
        steps: [],
        sources: [],
      });
    }
    return res.json(parsed);
  } catch (e) {
    return res.status(500).json({ error: String(e) });
  }
});

app.listen(PORT, () => {
  console.log(`Dad App running at http://localhost:${PORT}`);
  if (!API_KEY) console.log("Warning: ANTHROPIC_API_KEY is not set yet.");
});
