import { serve } from "../_shared/handler.mjs";
import { matches } from "../_shared/zip.mjs";

serve(async ({ db, user, pepper, body, reply }) => {
  if (
    typeof body?.answer !== "string" ||
    !body.answer.trim() ||
    body.answer.length > 256 ||
    typeof body.challenge_id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      body.challenge_id,
    )
  )
    return reply({ error: "invalid_submission" }, 400);
  const { data, error } = await db
    .from("user_challenges")
    .select("challenge_secrets!inner(flag_hash)")
    .eq("id", body.challenge_id)
    .eq("user_id", user)
    .eq("type", "nested_zip")
    .maybeSingle();
  if (error) throw error;
  if (!data) return reply({ error: "not_found" }, 404);
  const correct = matches(
    pepper,
    body.answer,
    data.challenge_secrets.flag_hash,
  );
  const result = await db.rpc("record_zip_attempt", {
    p_user: user,
    p_challenge: body.challenge_id,
    p_correct: correct,
  });
  if (result.error) throw result.error;
  return reply({ correct, solved_at: result.data });
});
