import { serve } from "../_shared/handler.mjs";
import { createItems, materialize } from "../_shared/daily.mjs";

serve(async ({ db, user, pepper, reply, body }) => {
  const claim = { p_user: user, p_owner: crypto.randomUUID() };
  async function rpc(extra = {}) {
    const { data, error } = await db.rpc("play_set", { ...claim, ...extra });
    if (error) throw error;
    return data;
  }
  let state;
  try {
    if (
      body?.after !== undefined &&
      (typeof body.after !== "string" ||
        !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(body.after))
    )
      return reply({ error: "invalid_round" }, 400);
    state = await rpc({ p_after: body?.after ?? null });
  } catch (e) {
    if (e.message === "onboarding_required")
      return reply({ error: "onboarding" }, 409);
    throw e;
  }
  if (state.waiting) return reply({ waiting: true }, 202);
  if (!state.ready) {
    const { items, metrics } = await createItems(state, pepper, (k) =>
      Deno.env.get(k),
    );
    state = await rpc({ p_day: state.day, p_items: items, p_metrics: metrics });
  }
  if (!state.ready) return reply({ waiting: true }, 202);
  return reply({
    day: state.day,
    bonusRounds: state.bonusRounds,
    challenges: state.rows.map((r) => materialize(r, pepper)),
  });
});
