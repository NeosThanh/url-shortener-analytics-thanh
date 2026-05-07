import { NextResponse } from "next/server";
import {
  analyticsWindow,
  parseDashboardDays,
} from "@/lib/dashboard/DateRange";
import { perLinkTotalsForExport } from "@/lib/dashboard/PerLinkExport";
import { fetchDashboardData } from "@/lib/dashboard/Query";
import { toCsv } from "@/lib/Csv";
import { createClient } from "@/lib/supabase/Server";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const days = parseDashboardDays(url.searchParams.get("days") ?? undefined);
  const { start, end } = analyticsWindow(days);
  const { links, clicks, error } = await fetchDashboardData(
    start.toISOString(),
    end.toISOString(),
  );
  if (error) {
    return NextResponse.json({ error }, { status: 500 });
  }

  const rows = perLinkTotalsForExport(links, clicks).map((r) => [
    r.slug,
    r.destination_url,
    String(r.click_count),
  ]);

  const csv = toCsv(["slug", "destination_url", "click_count"], rows);

  const filenameSafe = `link-analytics-last-${days}d-${start.toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filenameSafe}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
