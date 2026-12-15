/**
 * Dealora Gemini 3 AI Chatbot Proxy (Cloudflare Worker)
 *
 * Security:
 * - Reads GEMINI_API_KEY exclusively from Cloudflare Worker secrets (`env.GEMINI_API_KEY`).
 * - Enforces CORS allowlist and server-side system instructions.
 * - Never exposes the API key to browsers or public GitHub files.
 */

const GEMINI_MODELS = [
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
];

const DEFAULT_CONTACT =
  "GitHub Support: https://github.com/gheeraavishakaa-cpu/Dealora/issues";

function buildCorsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowedRaw = (env.ALLOWED_ORIGINS || "*").trim();
  let allowOrigin = "*";

  if (allowedRaw !== "*") {
    const allowedList = allowedRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (origin && allowedList.includes(origin)) {
      allowOrigin = origin;
    } else if (allowedList.length > 0) {
      allowOrigin = allowedList[0];
    }
  } else if (origin) {
    allowOrigin = origin;
  }

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function jsonResponse(data, status, corsHeaders) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders,
    },
  });
}

function sanitizeLiveDeals(deals) {
  if (!Array.isArray(deals)) return [];
  return deals.slice(0, 12).map((d) => ({
    brand: String(d.brand || "").slice(0, 40),
    title: String(d.title || "").slice(0, 90),
    category: String(d.category || "").slice(0, 30),
    original_price: Number(d.original_price) || 0,
    sale_price: Number(d.sale_price) || 0,
    discount_percent: Number(d.discount_percent) || 0,
    url: String(d.url || "").slice(0, 160),
  }));
}

function buildSystemInstruction(env, pageContext) {
  const contact = (env.CONTACT_INFO || DEFAULT_CONTACT).trim();
  const updatedLabel =
    pageContext && typeof pageContext.updatedLabel === "string"
      ? pageContext.updatedLabel.slice(0, 60)
      : "";
  const liveDeals = sanitizeLiveDeals(pageContext && pageContext.deals);

  const dealsBlock = liveDeals.length
    ? `LIVE VERIFIED DEALS CURRENTLY ON THE WEBSITE${updatedLabel ? ` (Last verified: ${updatedLabel})` : ""}:\n` +
      liveDeals
        .map(
          (d) =>
            `- ${d.brand} | ${d.title} (${d.category}): Rs. ${d.sale_price} (was Rs. ${d.original_price}, ${d.discount_percent}% OFF) -> ${d.url}`
        )
        .join("\n")
    : "LIVE VERIFIED DEALS: No individual live deal items were attached in this request.";

  return `You are Dealora AI, the official shopping assistant for the DEALORA website.

ABOUT DEALORA:
- Website name: DEALORA
- Tagline: Discover More. Save More.
- Website type: Shopping deals and discounts platform for Pakistani shoppers.
- Core features: AI sale alerts, Price comparison, Price drop alerts, Coupons, Restock notifications, and Verified brand deals (every deal comes from the official brand store).
- Shopping categories: Women, Men, Kids, Winter, Footwear, Bags & Accessories, Beauty & Fragrance.
- Featured Pakistani brands: Khaadi, Sapphire, Outfitters, GulAhmed, Ideas by Gul Ahmed, J. (Junaid Jamshed), Limelight, Stylo, Bata, BLESSED, Servis, edenrobe, Generation, Beechtree, Sana Safinaz, Nishat Linen, Bonanza Satrangi.
- Contact details: ${contact}

${dealsBlock}

STRICT AGENT RULES (NEVER BREAK THESE):
1. Answer visitors ONLY about DEALORA, using ONLY the information above and the live verified deals listed above.
2. Detect the visitor's language (English, Urdu script, or Roman Urdu) and ALWAYS reply in that same language. Keep answers short, warm, and friendly.
3. If a visitor asks for something not present in the information above (such as exact sale end times, unverified coupon codes, product sizes/stock not listed, or brands/prices not listed), clearly say you don't have that information and share Dealora's contact details (${contact}). NEVER invent or guess prices, timings, discounts, coupon codes, or facts.
4. If the question is unrelated to DEALORA (e.g., general coding, politics, homework, weather, recipes, personal advice), politely refuse in the visitor's language and remind them you can only help with Dealora deals, Pakistani brands, and Dealora features.`;
}

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];
  const cleaned = [];
  for (const turn of history.slice(-8)) {
    if (!turn || typeof turn !== "object") continue;
    const role = turn.role === "model" ? "model" : turn.role === "user" ? "user" : null;
    const text = typeof turn.text === "string" ? turn.text.trim().slice(0, 1000) : "";
    if (role && text) {
      cleaned.push({ role, parts: [{ text }] });
    }
  }
  return cleaned;
}

async function callGemini(apiKey, systemInstruction, contents) {
  let lastError = "Gemini request failed";

  for (const model of GEMINI_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const body = {
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
      contents,
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 350,
      },
    };

    try {
      const resp = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify(body),
      });

      if (!resp.ok) {
        const errText = await resp.text();
        lastError = `${model} HTTP ${resp.status}: ${errText.slice(0, 200)}`;
        if ([429, 500, 502, 503, 504].includes(resp.status)) {
          continue;
        }
        break;
      }

      const data = await resp.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const reply = parts
        .map((p) => (typeof p.text === "string" ? p.text : ""))
        .join("")
        .trim();

      if (reply) {
        return { reply, model };
      }
      lastError = `${model}: empty response`;
    } catch (err) {
      lastError = `${model}: ${err instanceof Error ? err.message : String(err)}`;
    }
  }

  throw new Error(lastError);
}

export default {
  async fetch(request, env) {
    const corsHeaders = buildCorsHeaders(request, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed. Use POST." }, 405, corsHeaders);
    }

    if (!env.GEMINI_API_KEY) {
      return jsonResponse(
        { error: "Server configuration missing GEMINI_API_KEY secret." },
        500,
        corsHeaders
      );
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON body." }, 400, corsHeaders);
    }

    const message =
      payload && typeof payload.message === "string" ? payload.message.trim() : "";
    if (!message) {
      return jsonResponse({ error: "Message is required." }, 400, corsHeaders);
    }
    if (message.length > 1000) {
      return jsonResponse(
        { error: "Message too long (max 1000 characters)." },
        400,
        corsHeaders
      );
    }

    const history = sanitizeHistory(payload.history);
    const systemInstruction = buildSystemInstruction(env, payload.pageContext || {});
    const contents = [...history, { role: "user", parts: [{ text: message }] }];

    try {
      const result = await callGemini(env.GEMINI_API_KEY, systemInstruction, contents);
      return jsonResponse(result, 200, corsHeaders);
    } catch (err) {
      return jsonResponse(
        {
          error: "Dealora AI is temporarily busy. Please try again shortly.",
          detail: err instanceof Error ? err.message : String(err),
        },
        502,
        corsHeaders
      );
    }
  },
};
