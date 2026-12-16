import { z } from "npm:zod@4.6.7";
import * as zip from "npm:fflate@0.8.4";
import { archive, flagFor, digest } from "./zip.mjs";

const types = ["nested_zip", "osint_doc", "encoded_log", "binary_strings"];
const objectives = [
  "Buka arsip berlapis",
  "Telusuri dokumen dan tanggal",
  "Dekode catatan kasus",
  "Temukan teks dalam data biner",
];
export function planDay({
  level,
  minutes,
  history,
  rows,
  day,
  bonusRounds = 0,
}) {
  const rank = ["beginner", "intermediate", "experienced"].indexOf(level);
  const count = Math.min(
    5,
    Math.max(1, Math.floor(minutes / [2.5, 5, 7][rank])),
  );
  const last = rows.at(-1) ?? history[0];
  const start = last ? (types.indexOf(last.type) + 1) % 4 : 0;
  return Array.from(
    { length: bonusRounds > 0 ? 2 : count - rows.length },
    (_, i) => {
      const idx = rows.length + i,
        type = types[(i + start) % 4];
      const r = crypto.getRandomValues(new Uint32Array(1))[0];
      const decoys =
        type === "nested_zip"
          ? rank * 2 + (r % 2)
          : type === "binary_strings"
            ? [0, 3, 7][rank] + (r % (rank ? 4 : 3))
            : 0;
      return {
        idx,
        type,
        plan: {
          version: 1,
          day,
          steps:
            rank + 1 + Number(type === "nested_zip" && rank === 2 && !!(r & 2)),
          decoys,
        },
      };
    },
  );
}
const field = z
  .string()
  .trim()
  .min(2)
  .max(55)
  .regex(/^[\p{L}\p{N} ,.:’'-]+$/u)
  .refine((s) => !/flag|https?|sudo|curl|wget/i.test(s));
const schema = z.strictObject({
  idx: z.number().int(),
  title: field,
  theme: field,
  organization: field,
  character: field,
  location: field,
  label: field
    .transform((value) =>
      value
        .toLowerCase()
        .replace(/[^a-z]/g, "")
        .slice(0, 16),
    )
    .pipe(z.string().min(3))
    .catch("kasus"),
  story: z
    .string()
    .min(20)
    .max(320)
    .regex(/^[\p{L}\p{N} ,.!?:’'-]+$/u)
    .refine((s) => !/flag|https?|sudo|curl|wget/i.test(s)),
  decoy: field,
});
const normalize = (s) => s?.toLowerCase().replace(/[^\p{L}\d]/gu, "");
export async function createItems(state, pepper, env) {
  const plans = planDay(state);
  const recent = [...state.history, ...state.rows.map((r) => r.flavor)];
  const used = new Set(
    recent.flatMap((r) => [normalize(r.title), normalize(r.theme)]),
  );
  const model = env("NVIDIA_MODEL") || "nvidia/nemotron-3.5-bolt-e4b";
  const key = env("NVIDIA_API_KEY");
  const started = Date.now();
  let providerStatus = 0;
  const diagnostic = {};
  const rejected = [];
  let entries = [],
    outcome = "fallback";
  if (plans.length && state.fresh && key) {
    try {
      const res = await fetch(
        "https://integrate.api.nvidia.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + key,
            "Content-Type": "application/json",
          },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            model,
            temperature: 0.45,
            max_tokens: 1200 + 250 * plans.length,
            chat_template_kwargs: { enable_thinking: false },
            response_format: {
              type: "json_schema",
              json_schema: {
                name: "daily",
                strict: true,
                schema: {
                  type: "object",
                  properties: {
                    challenges: {
                      type: "array",
                      minItems: plans.length,
                      maxItems: plans.length,
                      items: {
                        type: "object",
                        properties: Object.fromEntries(
                          Object.keys(schema.shape).map((k) => [
                            k,
                            { type: k === "idx" ? "integer" : "string" },
                          ]),
                        ),
                        required: Object.keys(schema.shape),
                        additionalProperties: false,
                      },
                    },
                  },
                  required: ["challenges"],
                  additionalProperties: false,
                },
              },
            },
            messages: [
              {
                role: "system",
                content:
                  "Generate exactly " +
                  plans.length +
                  " different items, one per task. Required numeric idx values in order: " +
                  plans.map((p) => p.idx).join(", ") +
                  ". Write fictional Indonesian CTF scenarios. Return ONLY JSON {challenges:[{idx,title,theme,organization,character,location,label,story,decoy}]}. Preserve numeric idx. All other fields are unique plain Indonesian text, 2-55 characters, letters digits spaces commas periods and hyphens only. label is a single lowercase ASCII word 3-16 letters for a filename. story is one short sentence, 30-100 characters. Choose original distinct fictional settings, people, document names and harmless decoy descriptions. Avoid recent themes and titles. Story provides motivation only. No filenames, instructions, hints, commands, real entities, URLs, flags or answers.",
              },
              {
                role: "user",
                content: JSON.stringify({
                  requiredCount: plans.length,
                  level: state.level,
                  variation: crypto.randomUUID(),
                  avoid: recent.map(({ title, theme }) => ({ title, theme })),
                  tasks: plans.map(({ idx, type, plan }) => ({
                    idx,
                    type,
                    ...plan,
                    mission: objectives[types.indexOf(type)],
                  })),
                }),
              },
            ],
          }),
        },
      );
      providerStatus = res.status;
      if (!res.ok) throw Error("provider");
      const payload = await res.json();
      const choice = payload.choices[0];
      const raw = choice.message.content;
      diagnostic.finish = choice.finish_reason;
      diagnostic.length = raw?.length ?? 0;
      diagnostic.tokens = payload.usage?.completion_tokens;
      const parsed = JSON.parse(
        raw.trim().replace(/^\x60{3}(json)?\s*|\x60{3}$/gi, ""),
      );
      if (Array.isArray(parsed.challenges)) entries = parsed.challenges;
      outcome = "received";
    } catch (e) {
      outcome =
        e.name === "TimeoutError"
          ? "timeout"
          : providerStatus !== 200
            ? "http_" + providerStatus
            : "invalid_json";
    }
  }
  const items = plans.map(({ idx, type, plan }) => {
    const seed = crypto.randomUUID().replaceAll("-", "");
    const found = entries.filter((x) => x?.idx === idx);
    const parsed = schema.safeParse(found.length === 1 ? found[0] : null);
    if (!parsed.success)
      rejected.push(parsed.error.issues.map((i) => i.path[0] ?? "shape"));
    let f = parsed.data;
    if (
      !f ||
      [f.title, f.theme, f.character, f.organization].some((v) =>
        used.has(normalize(v)),
      )
    ) {
      const code = seed.slice(0, 7);
      const place = [
        "Pelabuhan",
        "Planetarium",
        "Museum",
        "Studio",
        "Observatorium",
        "Galeri",
        "Stasiun",
        "Perpustakaan",
      ][(Math.floor(Date.parse(plan.day) / 86400000) + idx) % 8];
      f = {
        title: place + " " + code + " · " + objectives[types.indexOf(type)],
        theme: place + " " + code,
        organization: "Tim " + code,
        character: "Petugas " + code,
        location: place + " " + code,
        label: "arsip" + code,
        story:
          "Tim di " +
          place +
          " membutuhkan bantuanmu untuk menemukan kode verifikasi laporan " +
          code +
          ".",
        decoy: "Daftar inventaris",
        source: "fallback",
      };
    } else f = { ...f, source: "ai" };
    for (const v of [f.title, f.theme, f.character, f.organization])
      used.add(normalize(v));
    return {
      idx,
      type,
      plan,
      flavor: f,
      seed,
      hash: digest(pepper, flagFor(pepper, seed)),
    };
  });
  return {
    items,
    metrics: {
      model,
      outcome,
      providerStatus,
      diagnostic,
      rejected,
      latency_ms: Date.now() - started,
      ai_count: items.filter((x) => x.flavor.source === "ai").length,
    },
  };
}

export function materialize(row, pepper) {
  const { id, idx, type, difficulty, status, seed, plan, flavor: f } = row;
  const flag = flagFor(pepper, seed);
  const files = [];
  const add = (path, data) =>
    files.push({
      path,
      encoding: "base64",
      content: btoa(
        String.fromCharCode(
          ...(typeof data === "string" ? zip.strToU8(data) : data),
        ),
      ),
    });
  const mission = objectives[types.indexOf(type)];
  const base = {
    id,
    idx,
    type,
    status,
    difficulty,
    title: f.title,
    source: f.source,
    files,
  };
  if (!plan.version) {
    add("README.txt", "Buka soal.zip dan ikuti petunjuk di dalamnya.");
    add("soal.zip", archive(flag, zip));
    return { ...base, story: f.story };
  }
  const { steps, decoys, day } = plan;
  const code = seed.slice(0, 6).toUpperCase();
  const intro =
    [f.organization, f.location, day, f.character].join(" | ") + "\n";
  let task;
  if (type === "nested_zip") {
    let bytes;
    for (let i = steps; i >= 1; i--) {
      const dir = "lapis-" + i + "/";
      const contents = bytes
        ? {
            [dir + "lanjut.zip"]: bytes,
            [dir + "petunjuk.txt"]: zip.strToU8("Buka lanjut.zip"),
          }
        : { [dir + "jawaban.txt"]: zip.strToU8(intro + flag + "\n") };
      if (i === 1)
        for (let j = 0; j < decoys; j++)
          contents[dir + "memo" + j + ".txt"] = zip.strToU8(f.decoy + " " + j);
      bytes = zip.zipSync(contents, { mtime: new Date(2000, 0, 1), level: 0 });
    }
    add(f.label + ".zip", bytes);
    task =
      "Buka " +
      f.label +
      ".zip lalu telusuri setiap folder hingga jawaban.txt.";
  } else if (type === "encoded_log") {
    const layers = ["base64", "base64", "hex"].slice(0, steps);
    const payload = layers
      .slice()
      .reverse()
      .reduce(
        (s, l) =>
          l === "hex"
            ? Array.from(zip.strToU8(s), (b) =>
                b.toString(16).padStart(2, "0"),
              ).join("")
            : btoa(s),
        flag,
      );
    add(
      f.label + ".log",
      intro +
        "Urutan dekode: " +
        layers.join(" > ") +
        "\nINFO " +
        f.decoy +
        "\n" +
        code +
        " " +
        payload +
        "\n",
    );
    task =
      "Cari kasus " +
      code +
      " di " +
      f.label +
      ".log. Dekode kolom kedua sesuai urutan. Gunakan base64 -d untuk Base64 dan xxd -r -p untuk hex.";
  } else if (type === "binary_strings") {
    const lines = Array.from(
      { length: decoys },
      (_, i) => f.decoy + " " + i + " REF-" + code,
    );
    lines.splice(parseInt(seed.slice(0, 4), 16) % (decoys + 1), 0, flag);
    add(
      f.label + ".bin",
      Uint8Array.from(
        lines.flatMap((line) => [0, 255, 1, ...zip.strToU8(line), 0, 128]),
      ),
    );
    task =
      "Ambil teks dari " +
      f.label +
      ".bin dan temukan satu kode berformat FLAG{...}.";
  } else {
    const ref = (i) => f.label + "_" + code + "_" + i + ".txt";
    add(
      "brief.txt",
      intro + "Cari catatan " + ref(1) + " untuk tanggal " + day + ".\n",
    );
    for (let i = 1; i <= steps; i++)
      add(
        "records/" + ref(i),
        intro +
          "2000-01-01 | " +
          f.decoy +
          "\n" +
          day +
          " | " +
          (i === steps ? flag : "Lihat " + ref(i + 1)) +
          "\n",
      );
    task =
      "Mulai dari brief.txt. Ikuti nomor dokumen dan tanggal di folder records.";
  }
  add("README.txt", intro + task + "\n");
  return { ...base, story: f.story + " " + mission + ". Baca README.txt." };
}
