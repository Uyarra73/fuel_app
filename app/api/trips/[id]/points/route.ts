import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

type TripPointInput = {
  recordedAt: string;
  latitude: number;
  longitude: number;
  altitudeM?: number | null;
  speedKmh?: number | null;
  headingDeg?: number | null;
  accuracyM?: number | null;
  estimatedSegmentFuelL?: number | null;
};

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await request.json();
  const points = body.points as TripPointInput[] | undefined;

  if (!Array.isArray(points) || points.length === 0) {
    return NextResponse.json(
      { error: "BadRequest", message: "points must be a non-empty array" },
      { status: 400 }
    );
  }

  const inserted = [];

  for (const point of points) {
    const result = await query(
      `
        INSERT INTO trip_points (
          trip_id,
          recorded_at,
          latitude,
          longitude,
          altitude_m,
          speed_kmh,
          heading_deg,
          accuracy_m,
          estimated_segment_fuel_l
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *
      `,
      [
        id,
        point.recordedAt,
        point.latitude,
        point.longitude,
        point.altitudeM ?? null,
        point.speedKmh ?? null,
        point.headingDeg ?? null,
        point.accuracyM ?? null,
        point.estimatedSegmentFuelL ?? null
      ]
    );

    inserted.push(result.rows[0]);
  }

  return NextResponse.json({ data: inserted }, { status: 201 });
}
