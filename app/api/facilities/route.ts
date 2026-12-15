import { NextResponse } from "next/server";
import { FACILITIES, VILLAGES, facilitiesFor } from "@/lib/facilities";

/** GET /api/facilities?village=otenai — учреждения с расстоянием от села. Без параметра — весь справочник. */
export function GET(request: Request) {
  const village = new URL(request.url).searchParams.get("village");
  if (!village) return NextResponse.json({ villages: VILLAGES, facilities: FACILITIES });
  return NextResponse.json({
    village: VILLAGES.find((v) => v.id === village) ?? null,
    facilities: facilitiesFor(village).map(({ f, km, min }) => ({ ...f, km, min })),
  });
}
