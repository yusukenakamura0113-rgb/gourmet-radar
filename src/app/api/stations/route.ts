import { NextRequest, NextResponse } from "next/server";
import { searchStations } from "@/lib/stations";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const query = searchParams.get("q") ?? "";
  const rawPref = searchParams.get("pref");
  const rawLimit = searchParams.get("limit");

  const prefParsed = rawPref ? Number(rawPref) : null;
  const prefCode =
    prefParsed !== null &&
    Number.isInteger(prefParsed) &&
    prefParsed >= 1 &&
    prefParsed <= 47
      ? prefParsed
      : null;

  const limitParsed = rawLimit ? Number(rawLimit) : 40;
  const limit =
    Number.isFinite(limitParsed) && limitParsed >= 1
      ? Math.min(Math.floor(limitParsed), 100)
      : 40;

  const result = searchStations({ query, prefCode, limit });

  return NextResponse.json(result, {
    status: 200,
    headers: {
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
