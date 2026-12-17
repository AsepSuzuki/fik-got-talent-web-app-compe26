import { serve } from "../_shared/handler.mjs";
import { cue, feedback } from "../_shared/hints.mjs";
import { z } from "npm:zod@4.6.7";

const input = z
  .object({
    challenge_id: z.uuid(),
    level: z.int().min(1).max(3),
    reason: z.enum(["format", "case", "mismatch", "retry"]),
  })
  .strict();

async function explain(context: object) {
  const custom = Deno.env.get("HELPER_API_URL");
  const key =
    Deno.env.get("HELPER_API_KEY") ||
    (!custom && Deno.env.get("NVIDIA_API_KEY"));
  if (!key) return null;
  const url = custom || "https://integrate.api.nvidia.com/v1/chat/completions";
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(5000),
    body: JSON.stringify({
      model:
        Deno.env.get("HELPER_MODEL") ||
        Deno.env.get("NVIDIA_MODEL") ||
        "nvidia/nemotron-3.5-bolt-e4b",
      temperature: 0.25,
      max_tokens: 300,
      messages: [
        {
          role: "system",
          content:
            "Kamu tutor Linux untuk pemula. Dalam 1–2 kalimat bahasa Indonesia, jelaskan mengapa langkah petunjuk ini membantu memperbaiki kesalahan siswa. Batasi pada langkah ini. Jangan mengarang nama berkas, hasil terminal, kode atau jawaban. Tanpa format Markdown, URL, atau contoh flag.",
        },
        { role: "user", content: JSON.stringify(context) },
      ],
    }),
  });
  if (!response.ok) return null;
  const text = (await response.json()).choices?.[0]?.message?.content?.trim();
  if (
    typeof text !== "string" ||
    text.length < 12 ||
    text.length > 400 ||
    /[{}<>]|flag\s*[:=]|https?:|[a-f0-9]{12}/i.test(text)
  )
    return null;
  return text;
}

serve(async ({ db, user, body, reply }) => {
  const parsed = input.safeParse(body);
  if (!parsed.success) return reply({ error: "invalid_hint" }, 400);
  const { challenge_id, level, reason } = parsed.data;
  const { data: task, error } = await db
    .from("user_challenges")
    .select("type,difficulty")
    .eq("id", challenge_id)
    .eq("user_id", user)
    .maybeSingle();
  if (error) throw error;
  if (!task) return reply({ error: "not_found" }, 404);
  const step = cue(task.type, level);
  const { data: claim, error: failed } = await db.rpc("claim_hint", {
    p_user: user,
    p_challenge: challenge_id,
    p_level: level,
    p_reason: reason,
    p_fallback: step,
  });
  if (failed) throw failed;
  if (!claim) return reply({ error: "unavailable" }, 409);
  if (claim.generate) {
    const message = await explain({
      jenis: task.type,
      kesulitan: task.difficulty,
      tingkat: level,
      kesalahan: feedback[reason],
      petunjuk: step,
    }).catch(() => null);
    if (message) {
      const { error } = await db
        .from("hint_logs")
        .update({ response: message, source: "ai" })
        .eq("id", claim.id)
        .eq("user_id", user);
      if (!error) return reply({ message, source: "ai" });
    }
  }
  return reply({ message: claim.message, source: claim.source });
});
