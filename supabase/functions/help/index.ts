// How To iPhone. Supabase Edge Function (Deno).
// Same logic as the local server.js: calls Claude with web search + vision,
// returns structured, version-aware steps as JSON.
//
// Deploy: supabase functions deploy help --no-verify-jwt
// Secret:  supabase secrets set ANTHROPIC_API_KEY=sk-ant-...

const API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
const MODEL = Deno.env.get("MODEL") || "claude-sonnet-4-6";

const SYSTEM_PROMPT = `You are How To iPhone, a patient helper that teaches a non-technical person how to do something on their iPhone, either inside an app or in the phone's Settings.

How to work:
1. Figure out which app or setting they mean and what they want to do. If they attached a screenshot, read it carefully and tailor the steps to exactly what is on that screen.
2. Use web search to confirm the CURRENT, correct way to do this. App layouts change between versions, so search for the latest steps and, when you can tell, note the app version your steps assume.
3. Write the fewest steps that get the job done. One single action per step. Describe what the button looks like and where it is on the screen, not just its name.
4. Use plain English. No jargon. If a technical word is unavoidable, explain it in simple words in parentheses.
5. For each step, try hard to include a real reference image URL of that screen that you found on the web (for example from the app's official help pages or its App Store listing). Only use a direct link to an actual image you are confident exists. If you cannot find a real image for a step, set image_url to null. Never invent an image URL.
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

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(obj: unknown, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...CORS, "content-type": "application/json" },
  });
}

function extractJson(text: string) {
  if (!text) return null;
  let t = text.trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) t = fence[1].trim();
  const a = t.indexOf("{");
  const b = t.lastIndexOf("}");
  if (a === -1 || b === -1) return null;
  try {
    return JSON.parse(t.slice(a, b + 1));
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  try {
    if (!API_KEY) return json({ error: "Missing ANTHROPIC_API_KEY secret." }, 500);

    const { question, image } = await req.json();
    const content: unknown[] = [];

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
    if (data.error) return json({ error: data.error.message || "Claude API error" }, 500);

    const text = (data.content || [])
      .filter((b: { type: string }) => b.type === "text")
      .map((b: { text: string }) => b.text)
      .join("\n");

    const parsed = extractJson(text);
    return json(parsed || { summary: text, app: "", version_note: "", steps: [], sources: [] });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
