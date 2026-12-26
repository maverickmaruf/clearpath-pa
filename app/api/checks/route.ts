import { NextResponse } from "next/server";
import { evidenceAgent } from "@/lib/agents";
import { fail, limited } from "@/lib/http";
import { runBias, runGolden } from "@/lib/golden";
export const maxDuration = 60;
export async function POST(req: Request) {
  if (limited(req)) return fail("Too many AI requests. Try again in a minute.", 429);
  const [golden, bias] = await Promise.all([runGolden(evidenceAgent), runBias(evidenceAgent)]);
  return NextResponse.json({ golden, bias });
}