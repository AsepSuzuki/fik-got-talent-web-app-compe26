import { createHash } from "node:crypto";

const expected =
  "28e69ef5a8c6eae379a79a7220532ec9b61915a9e080799c264a806321668286";

export async function POST(request: Request) {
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
