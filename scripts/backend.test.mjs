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
    await db.exec(
      await Bun.file(
        "supabase/migrations/20261217000300_helper_stats.sql",
      ).text(),
    );
    await db.exec("grant usage on schema auth to authenticated");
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
    const hint = async (level, user = a) =>
      (
        await rows(
          `select claim_hint('${user}','${challenge.id}',${level},'format','Read the brief') as result`,
        )
      )[0].result;
    expect(await hint(1)).toBeNull();
    await rows(submit.replace("true", "false"));
    expect(await hint(1, b)).toBeNull();
    expect(await hint(2)).toBeNull();
    expect((await hint(1)).generate).toBe(true);
    expect(await hint(1)).toEqual({
      message: "Read the brief",
      source: "fallback",
    });
    expect((await hint(2)).generate).toBe(true);
    await db.exec(`reset role;
      insert into hint_logs(user_id,user_challenge_id,help_level,response)
        select '${a}','${challenge.id}',1,'earlier hint' from generate_series(1,10);
      set role service_role;`);
    expect((await hint(3)).generate).toBe(false);
    expect(await hint(4)).toBeNull();
    await rows(submit);
    await rows(submit);
    await db.exec("set role authenticated");
    await expect(hint(1)).rejects.toThrow();
    const stats = async () =>
      (await rows("select account_stats() as stats"))[0].stats;
    await db.exec(
      `begin; select study_tick('${challenge.id}'); select study_tick('${challenge.id}'); commit;`,
    );
    expect(await stats()).toMatchObject({
      solved: 1,
      streak: 1,
      seconds: 15,
      types: { nested_zip: 1 },
    });
    expect((await stats()).week).toHaveLength(7);
    expect((await stats()).week.at(-1).solved).toBe(1);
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
    await db.exec(`reset role;
      insert into activity_daily(user_id,day,challenges_solved)
        select '${a}',(now() at time zone 'Asia/Jakarta')::date-i,1 from unnest(array[1,2,4]) i;
      set role authenticated;`);
    expect((await stats()).streak).toBe(3);
    await db.exec("set role service_role");
    const capped = await play(anchor);
    expect(capped.ready).toBe(true);
    expect(capped.bonusRounds).toBe(2);
    expect(capped.rows).toHaveLength(6);
    await db.exec("set role authenticated");
    await expect(play(anchor)).rejects.toThrow();
    await db.exec(`set request.jwt.claim.sub='${b}'`);
    await rows(`select study_tick('${challenge.id}')`);
    expect(await stats()).toMatchObject({ solved: 0, streak: 0, seconds: 0 });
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
