import * as zip from "npm:fflate@0.8.4";
import { serve } from "../_shared/handler.mjs";
import { archive, digest, flagFor } from "../_shared/zip.mjs";

serve(async ({ db, user, pepper, reply }) => {
  const seed = crypto.randomUUID().replaceAll("-", "");
  const { data, error } = await db
    .rpc("issue_zip", {
      p_user: user,
      p_seed: "\\x" + seed,
      p_hash: digest(pepper, flagFor(pepper, seed)),
      p_flavor: {
        title: "Arsip yang Terkunci Berlapis",
        story:
          "Sebuah arsip lama ditemukan di server latihan. Di dalamnya ada petunjuk menuju flag. Buka lapis demi lapis, jangan buru-buru.",
        source: "fallback",
      },
    })
    .single();
  if (error?.message === "onboarding_required")
    return reply({ error: "onboarding" }, 409);
  if (error) throw error;
  const bytes = archive(flagFor(pepper, data.seed.slice(2)), zip);
  return reply({
    challenges: [
      {
        id: data.id,
        status: data.status,
        type: "nested_zip",
        idx: 0,
        ...data.flavor,
        files: [
          {
            path: "soal.zip",
            encoding: "base64",
            content: btoa(String.fromCharCode(...bytes)),
          },
        ],
      },
    ],
  });
});
