import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { answer } from "@/lib/chat/engine";
import { getChatKnowledge } from "@/lib/chat/knowledge";
import { rateLimit } from "@/lib/security/request-guard";

const bodySchema = z.object({ message: z.string().trim().min(1).max(500) });

/**
 * POST /api/chat  { message } → { text, links[], unknown?, suggestions? }
 * The "Message us" assistant. Answers only from CPPMI's own catalog, data sheets, company
 * profile and policies (see src/lib/chat). Nothing is stored.
 */
export async function POST(req: NextRequest) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Type a question (up to 500 characters)." }, { status: 400 });
  }
  if (!(await rateLimit("chat", { limit: 40, windowSeconds: 600 }))) {
    return NextResponse.json(
      { error: "Too many questions in a short time — please wait a few minutes." },
      { status: 429 },
    );
  }
  try {
    const knowledge = await getChatKnowledge();
    return NextResponse.json(answer(parsed.data.message, knowledge));
  } catch (err) {
    console.error("[chat]", err);
    return NextResponse.json(
      { error: "The assistant is unavailable right now. Please call or email us." },
      { status: 503 },
    );
  }
}
