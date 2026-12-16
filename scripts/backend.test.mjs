import { test, expect } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import * as zip from "fflate";
import {
  archive,
  digest,
  flagFor,
  matches,
} from "../supabase/functions/_shared/zip.mjs";

test("personalized archive and case-sensitive validation", () => {
  const pepper = "testing";
  const flag = flagFor(pepper, "a");
  const hash = digest(pepper, flag);
  const outer = zip.unzipSync(archive(flag, zip));
  const inner = zip.unzipSync(outer["lapis-1/arsip.zip"]);
  expect(zip.strFromU8(inner["lapis-2/jawaban.txt"])).toContain(flag);
  expect(matches(pepper, " " + flag + " ", hash)).toBe(true);
  expect(matches(pepper, flag.toLowerCase(), hash)).toBe(false);
  expect(matches(pepper, flagFor(pepper, "b"), hash)).toBe(false);
});

test("migration, ownership, daily issuance and exactly-once solve", async () => {
  const db = new PGlite();
  const a = crypto.randomUUID(),
    b = crypto.randomUUID();
  const rows = async (sql) => (await db.query(sql)).rows;
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth;
      create table auth.users(id uuid primary key,raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub')::uuid$$;
      insert into auth.users values ('${a}','{}');`);
    await db.exec(
      await Bun.file(
        "supabase/migrations/20261216000100_cyberlearn.sql",
      ).text(),
    );
    await db.exec(
      await Bun.file("supabase/migrations/20261217000100_daily.sql").text(),
    );
    await db.exec(
      await Bun.file("supabase/migrations/20261217000200_bonus.sql").text(),
    );
    await db.exec(`insert into auth.users values ('${b}','{}');
      set role authenticated; set request.jwt.claim.sub='${a}';`);
    expect(await rows("select id from profiles")).toEqual([{ id: a }]);
    await db.exec(
      "update profiles set difficulty='beginner',minutes_per_day=5,onboarded_at=now()",
    );
    const issue = `select * from issue_zip('${a}','first','hash','{}')`;
    await expect(rows(issue)).rejects.toThrow();
    await expect(rows("select * from challenge_secrets")).rejects.toThrow();
    await expect(
      rows("update user_challenges set status='solved'"),
    ).rejects.toThrow();
    await db.exec("set role service_role");
    await expect(rows(issue.replace(a, b))).rejects.toThrow(
      "onboarding_required",
    );
    const [challenge] = await rows(issue);
    expect(await rows(issue.replace("first", "other"))).toEqual([challenge]);
    const owner = crypto.randomUUID();
    const claim = async (token) =>
      (await rows(`select daily_set('${a}','${token}') as state`))[0].state;
    expect((await claim(owner)).fresh).toBe(true);
    expect((await claim(crypto.randomUUID())).waiting).toBe(true);
    await rows(
      `select daily_set('${a}','${owner}','[{"idx":1,"type":"osint_doc","plan":{},"flavor":{},"seed":"abcd","hash":"test"}]')`,
    );
    expect((await claim(crypto.randomUUID())).rows).toHaveLength(2);
    const submit = `select record_attempt('${a}','${challenge.id}',true)`;
    await expect(rows(submit.replace(a, b))).rejects.toThrow();
    await rows(submit.replace("true", "false"));
    await rows(submit);
    await rows(submit);
    await db.exec("set role authenticated");
    expect(await rows("select challenges_solved from activity_daily")).toEqual([
      { challenges_solved: 1 },
    ]);
    expect(await rows("select * from attempts")).toHaveLength(2);
    expect(
      await rows(
        "select status from user_challenges where idx=0 and for_date=(now() at time zone 'Asia/Jakarta')::date",
      ),
    ).toEqual([{ status: "solved" }]);
    await db.exec("set role service_role");
    const play = async (after, owner = crypto.randomUUID(), items = null) =>
      (
        await db.query("select play_set($1,$2,$3,$4) as state", [
          a,
          owner,
          after,
          items && JSON.stringify(items),
        ])
      ).rows[0].state;
    const solve = async (id) =>
      rows(`select record_attempt('${a}','${id}',true)`);
    const previous = (await play(null)).rows.at(-1).id;
    expect((await play(previous)).bonusRounds).toBe(0);
    await solve(previous);
    let anchor = previous;
    for (const round of [1, 2]) {
      const token = crypto.randomUUID();
      const start = await play(anchor, token);
      expect(start.fresh).toBe(true);
      expect(start.bonusRounds).toBe(round);
      expect((await play(anchor)).waiting).toBe(true);
      const payload = [0, 1].map((i) => ({
        idx: start.rows.length + i,
        type: "encoded_log",
        plan: {},
        flavor: {},
        seed: "abcd",
        hash: "test",
      }));
      await expect(play(null, token, payload.slice(1))).rejects.toThrow(
        "invalid_bonus_size",
      );
      const result = await play(null, token, payload);
      expect(result.rows.length).toBe(2 + 2 * round);
      for (const row of result.rows.slice(-2)) await solve(row.id);
      expect((await play(anchor)).ready).toBe(true);
      anchor = result.rows.at(-1).id;
    }
    const capped = await play(anchor);
    expect(capped.ready).toBe(true);
    expect(capped.bonusRounds).toBe(2);
    expect(capped.rows).toHaveLength(6);
    await db.exec("set role authenticated");
    await expect(play(anchor)).rejects.toThrow();
    await db.exec(`set request.jwt.claim.sub='${b}'`);
    for (const table of [
      "attempts",
      "activity_daily",
      "user_challenges",
      "hint_logs",
    ])
      expect(await rows("select * from " + table)).toHaveLength(0);
    await db.exec("set role anon");
    await expect(rows("select * from profiles")).rejects.toThrow();
  } finally {
    await db.close();
  }
}, 30000);
