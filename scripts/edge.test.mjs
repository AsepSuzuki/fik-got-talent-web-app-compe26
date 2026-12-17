// Run the Deno entrypoints with the real Supabase JS client and a local HTTP stub.
import { expect, test, mock } from "bun:test";
import * as supabase from "@supabase/supabase-js";
import * as zod from "zod";
mock.module("npm:zod@4.6.7", () => zod);
import * as zip from "fflate";
mock.module("npm:@supabase/supabase-js@2.120.1", () => supabase);
mock.module("npm:fflate@0.8.4", () => zip);

test("Edge handlers authenticate, deliver a stable ZIP and grade the owner's flag", async () => {
  const id = crypto.randomUUID(),
    user = crypto.randomUUID();
  const original = globalThis.fetch;
  const env = {
    SUPABASE_URL: "https://example.invalid",
    SUPABASE_SERVICE_ROLE_KEY: "test",
    FLAG_PEPPER: "test-pepper",
  };
  let endpoint, issued, recorded;
  globalThis.Deno = {
    env: { get: (name) => env[name] },
    serve: (fn) => {
      endpoint = fn;
    },
  };
  globalThis.fetch = async (input, init) => {
    const req = new Request(input, init);
    const { pathname, searchParams } = new URL(req.url);
    if (pathname === "/auth/v1/user")
      return req.headers.get("authorization") === "Bearer valid"
        ? Response.json({ id: user })
        : Response.json({ message: "denied" }, { status: 401 });
    if (pathname === "/rest/v1/rpc/play_set") {
      const payload = await req.json();
      if (payload.p_items)
        issued = {
          ...payload.p_items[0],
          p_user: payload.p_user,
          id,
          status: "pending",
        };
      return Response.json({
        ready: !!issued,
        day: "2026-12-17",
        level: "beginner",
        minutes: 5,
        history: [],
        rows: issued ? [issued] : [],
      });
    }
    if (pathname === "/rest/v1/rpc/claim_hint") {
      const payload = await req.json();
      return Response.json({
        id: 1,
        generate: true,
        source: "fallback",
        message: payload.p_fallback,
      });
    }
    if (pathname === "/rest/v1/hint_logs")
      return new Response(null, { status: 204 });
    if (pathname === "/v1/chat/completions") {
      recorded = await req.json();
      return Response.json({
        choices: [{ message: { content: env.EXAMPLE } }],
      });
    }
    if (pathname === "/rest/v1/user_challenges") {
      const owned =
        searchParams.get("user_id") === "eq." + user &&
        searchParams.get("id") === "eq." + id;
      return Response.json(
        owned
          ? [
              {
                type: "nested_zip",
                difficulty: "beginner",
                challenge_secrets: { flag_hash: issued.hash },
              },
            ]
          : [],
      );
    }
    if (pathname === "/rest/v1/rpc/record_attempt") {
      recorded = await req.json();
      return Response.json(
        recorded.p_correct ? new Date().toISOString() : null,
      );
    }
    throw Error(pathname);
  };
  const invoke = (body = {}, token = "valid") =>
    endpoint(
      new Request(env.SUPABASE_URL, {
        method: "POST",
        headers: { authorization: "Bearer " + token },
        body: JSON.stringify(body),
      }),
    );
  try {
    await import("../supabase/functions/generate-challenges/index.ts");
    expect((await invoke({}, "invalid")).status).toBe(401);
    expect(issued).toBeUndefined();
    const {
      challenges: [item],
    } = await (await invoke()).json();
    expect(issued.p_user).toBe(user);
    expect(item.seed).toBeUndefined();
    expect(item.flag_hash).toBeUndefined();
    expect((await (await invoke()).json()).challenges[0]).toEqual(item);
    const outer = zip.unzipSync(Uint8Array.fromBase64(item.files[0].content));
    const answer = zip
      .strFromU8(outer["lapis-1/jawaban.txt"])
      .trim()
      .split("\n")
      .at(-1);
    await import("../supabase/functions/submit-flag/index.ts");
    expect((await invoke({ challenge_id: id, answer: " " })).status).toBe(400);
    expect(
      (await invoke({ challenge_id: crypto.randomUUID(), answer })).status,
    ).toBe(404);
    expect(recorded).toBeUndefined();
    expect(
      (await (await invoke({ challenge_id: id, answer: "wrong" })).json())
        .correct,
    ).toBe(false);
    expect(
      (await (await invoke({ challenge_id: id, answer })).json()).correct,
    ).toBe(true);
    expect(recorded).toEqual({
      p_user: user,
      p_challenge: id,
      p_correct: true,
    });
    await import("../supabase/functions/ai-helper/index.ts");
    const request = { challenge_id: id, level: 1, reason: "format" };
    expect((await invoke(request, "invalid")).status).toBe(401);
    expect((await invoke({ ...request, answer })).status).toBe(400);
    expect(
      (await invoke({ ...request, challenge_id: crypto.randomUUID() })).status,
    ).toBe(404);
    expect((await (await invoke(request)).json()).source).toBe("fallback");
    env.NVIDIA_API_KEY = "test";
    env.EXAMPLE =
      "Baca README.txt untuk mengetahui arsip mana yang perlu dibuka.";
    expect(await (await invoke(request)).json()).toEqual({
      source: "ai",
      message: env.EXAMPLE,
    });
    for (const secret of [answer, issued.seed, issued.hash, id, user])
      expect(JSON.stringify(recorded)).not.toContain(secret);
    env.EXAMPLE = answer;
    expect((await (await invoke(request)).json()).source).toBe("fallback");
  } finally {
    globalThis.fetch = original;
    delete globalThis.Deno;
  }
});

test("planner honors all time budgets, rotates and keeps seeds out of prompts", async () => {
  const { planDay, createItems, materialize } =
    await import("../supabase/functions/_shared/daily.mjs");
  const base = {
    day: "2026-12-17",
    fresh: true,
    rows: [],
    history: [],
    minutes: 5,
    level: "beginner",
  };
  for (const [level, counts] of Object.entries({
    beginner: [2, 4, 5],
    intermediate: [1, 2, 3],
    experienced: [1, 1, 2],
  })) {
    counts.forEach((count, i) => {
      const tasks = planDay({ ...base, level, minutes: (i + 1) * 5 });
      expect(tasks).toHaveLength(count);
      expect(tasks.every((t, j) => t.type !== tasks[j - 1]?.type)).toBe(true);
    });
  }
  const original = globalThis.fetch;
  let calls = 0,
    prompt;
  try {
    globalThis.fetch = async (_, req) => {
      calls++;
      prompt = req.body;
      const item = {
        idx: 0,
        title: "Langit Jingga",
        theme: "Astronomi",
        organization: "Langit Merah",
        character: "Ayu",
        location: "Kota Sinar",
        label: "bintang",
        story: "Ayu ingin menemukan catatan pengamatan bulan lalu.",
        decoy: "Laporan cuaca",
      };
      return Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({ challenges: [item, { idx: 1 }] }),
            },
          },
        ],
      });
    };
    const { items } = await createItems(base, "private-pepper", () => "test");
    expect(calls).toBe(1);
    expect(items.map((i) => i.flavor.source)).toEqual(["ai", "fallback"]);
    for (const item of items) {
      expect(prompt).not.toContain(item.seed);
      expect(prompt).not.toContain("private-pepper");
      expect(materialize(item, "private-pepper")).toEqual(
        materialize(item, "private-pepper"),
      );
    }
    const next = await createItems(
      { ...base, history: [items[0].flavor] },
      "private-pepper",
      () => "test",
    );
    expect(next.items[0].flavor.source).toBe("fallback");
  } finally {
    globalThis.fetch = original;
  }
});
