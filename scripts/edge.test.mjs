// Run the Deno entrypoints with the real Supabase JS client and a local HTTP stub.
import { expect, test, mock } from "bun:test";
import * as supabase from "@supabase/supabase-js";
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
    if (pathname === "/rest/v1/rpc/issue_zip") {
      issued ??= await req.json();
      return Response.json({
        id,
        seed: issued.p_seed,
        flavor: issued.p_flavor,
        status: "pending",
      });
    }
    if (pathname === "/rest/v1/user_challenges") {
      const owned =
        searchParams.get("user_id") === "eq." + user &&
        searchParams.get("id") === "eq." + id;
      return Response.json(
        owned ? [{ challenge_secrets: { flag_hash: issued.p_hash } }] : [],
      );
    }
    if (pathname === "/rest/v1/rpc/record_zip_attempt") {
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
    const inner = zip.unzipSync(outer["lapis-1/arsip.zip"]);
    const answer = zip
      .strFromU8(inner["lapis-2/jawaban.txt"])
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
  } finally {
    globalThis.fetch = original;
    delete globalThis.Deno;
  }
});
