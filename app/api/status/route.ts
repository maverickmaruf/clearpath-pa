import { NextResponse } from "next/server";
import { liveMode } from "@/lib/agents";
export const dynamic = "force-dynamic";
export const GET = () => NextResponse.json({ mode: liveMode() ? "Live model" : "Offline extractor" });