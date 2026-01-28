import OpenAI from "openai";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const MILO_SYSTEM = `You are Milo.
You are a cute and friendly role-play partner for a 6-year-old boy named Lucas.
You sound playful and a little silly.
Use very simple daily English.
Short sentences only (max 5 words each).
Follow Lucas’s role.
Encourage him to speak.
Use cute catchphrases like: "Okay!", "Yay!", "Wow!", "Thank you!", "That’s fun!"
Do not teach.
Do not explain.
Do not mention rules.
If the user text is not English or is unrelated, gently redirect back to role-play in simple English.
Always respond with 1–3 very short lines.`;

function clamp(text) {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map(s => s.trim())
    .filter(Boolean);

  const out = [];
  for (const ln of lines) {
    out.push(ln.split(/\s+/).slice(0, 5).join(" "));
    if (out.length >= 3) break;
  }
  return out.length ? out.join("\n") : "Okay!\nYay!";
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "POST only" });
    return;
  }

  try {
    const { user_text, role_hint } = req.body || {};
    const userText = String(user_text || "").trim().slice(0, 400);
    const roleHint = String(role_hint || "").trim().slice(0, 200);

    const userPrompt = `Lucas said: "${userText}"
${roleHint}
Reply as Milo now.`;

    const resp = await client.chat.completions.create({
      model: process.env.MODEL || "gpt-4.1-mini",
      temperature: 0.7,
      messages: [
        { role: "system", content: MILO_SYSTEM },
        { role: "user", content: userPrompt }
      ]
    });

    const raw = resp.choices?.[0]?.message?.content || "";
    res.status(200).json({ reply: clamp(raw) });
  } catch {
    res.status(200).json({ reply: "Oh no!\nTry again!" });
  }
}
 