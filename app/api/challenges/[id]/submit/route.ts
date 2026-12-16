import { createHash } from "node:crypto";

import practice from "@/lib/practice-hashes.json";
const hashes: Record<string, string> = {
  ...practice,
  "1": "28e69ef5a8c6eae379a79a7220532ec9b61915a9e080799c264a806321668286",
};

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!Object.hasOwn(hashes, id))
    return Response.json({ correct: false }, { status: 404 });
  const expected = hashes[id];
  const body = await request.json().catch(() => null);
  if (typeof body?.answer !== "string" || !body.answer.trim()) {
    return Response.json({ correct: false }, { status: 400 });
  }
  return Response.json({
    correct:
      createHash("sha256").update(body.answer.trim()).digest("hex") ===
      expected,
  });
}
