import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  const result = await query("SELECT NOW() AS server_time");

  return NextResponse.json({
    status: "ok",
    database: "connected",
    serverTime: result.rows[0].server_time
  });
}
