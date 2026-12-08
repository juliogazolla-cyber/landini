import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM } from "./_prompt.js";

// A chave fica só na variável de ambiente ANTHROPIC_API_KEY da Vercel.
const API_KEY = process.env.ANTHROPIC_API_KEY || process.env.claude || process.env.CLAUDE;
const client = new Anthropic({ apiKey: API_KEY });

const MAX_MSGS = 40;
const MAX_CHARS = 1000;

export default async function handler(req, res) {
  if (req.method === "GET" && "check" in (req.query || {})) {
    res.status(200).json({ key: Boolean(API_KEY) });
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }
  const body = typeof req.body === "string" ? safeJson(req.body) : req.body;
  const transcript = Array.isArray(body?.transcript) ? body.transcript : null;
  const lead = body?.lead && typeof body.lead === "object" ? body.lead : {};
  if (!transcript || transcript.length === 0 || transcript.length > MAX_MSGS) {
    res.status(400).json({ error: "bad_request" });
    return;
  }
  const leadJson = JSON.stringify(lead).slice(0, 3000);
  const conversa = transcript
    .map((m) => (m.who === "out" ? "CLIENTE: " : "LÍDIA: ") + String(m.text || "").slice(0, MAX_CHARS))
    .join("\n");

  try {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      cache_control: { type: "ephemeral" },
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: `ESTADO ATUAL DO LEAD:\n${leadJson}\n\nCONVERSA ATÉ AGORA:\n${conversa}\n\nResponda agora como a Lídia, somente com o JSON no formato pedido.`,
        },
      ],
    });
    if (response.stop_reason === "refusal") {
      res.status(502).json({ error: "refusal" });
      return;
    }
    const text = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");
    res.status(200).json({ text });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      res.status(500).json({ error: "api_key" });
    } else if (error instanceof Anthropic.RateLimitError) {
      res.status(429).json({ error: "rate_limited" });
    } else if (error instanceof Anthropic.APIError) {
      res.status(502).json({ error: "api_error", status: error.status, detail: String(error.message || "").slice(0, 300) });
    } else {
      res.status(500).json({ error: "server_error", detail: String(error?.message || "").slice(0, 300) });
    }
  }
}

function safeJson(s) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
