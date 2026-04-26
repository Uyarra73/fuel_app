import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  const result = await query(
    `
      SELECT id, display_name, email, created_at
      FROM users
      ORDER BY created_at DESC
      LIMIT 50
    `
  );

  return NextResponse.json({ data: result.rows });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { displayName, email, locale = "es-ES" } = body;

  if (!displayName || !email) {
    return NextResponse.json(
      { error: "BadRequest", message: "displayName and email are required" },
      { status: 400 }
    );
  }

  const result = await query(
    `
      INSERT INTO users (display_name, email, locale)
      VALUES ($1, $2, $3)
      RETURNING id, display_name, email, locale, created_at
    `,
    [displayName, email, locale]
  );

  return NextResponse.json({ data: result.rows[0] }, { status: 201 });
}
