import { createHmac, timingSafeEqual } from "node:crypto";

export function digest(pepper, value) {
  return createHmac("sha256", pepper).update(value).digest("hex");
}

export function flagFor(pepper, seed) {
  return "FLAG{" + digest(pepper, "zip:" + seed).slice(0, 20) + "}";
}

export function matches(pepper, answer, expected) {
  const encode = new TextEncoder();
  return timingSafeEqual(
    encode.encode(digest(pepper, answer.trim())),
    encode.encode(expected),
  );
}

export function archive(flag, { zipSync, strToU8 }) {
  const options = { mtime: new Date(2000, 0, 1), level: 0 };
  const inner = zipSync(
    {
      "lapis-2/jawaban.txt": strToU8(
        "Selamat! Kamu menemukan flag.\n\n" + flag + "\n",
      ),
    },
    options,
  );
  return zipSync(
    {
      "lapis-1/petunjuk.txt": strToU8(
        "Bagus! Kamu berhasil membuka lapisan pertama.\nMasih ada satu arsip lagi di folder ini.\nBuka arsip tersebut untuk menemukan jawaban.\n",
      ),
      "lapis-1/arsip.zip": inner,
    },
    options,
  );
}
