import type { ClickRow, LinkRow } from "@/lib/dashboard/Aggregate";
import { createClient } from "@/lib/supabase/Server";

type DashboardDataResult =
  | { links: LinkRow[]; clicks: ClickRow[]; error?: never }
  | { links: LinkRow[]; clicks: ClickRow[]; error: string };

/**
 * Shared loader for dashboard and export endpoints.
 * Keeps query logic in one place to avoid drift.
 */
export async function fetchDashboardData(
  startIso: string,
  endIso: string,
): Promise<DashboardDataResult> {
  const supabase = await createClient();

  const { data: linksRaw, error: linksError } = await supabase
    .from("links")
    .select("id, slug, destination_url")
    .order("created_at", { ascending: false });

  if (linksError) {
    return { links: [], clicks: [], error: `Could not load links: ${linksError.message}` };
  }

  const links = (linksRaw ?? []) as LinkRow[];
  if (links.length === 0) {
    return { links: [], clicks: [] };
  }

  const ids = links.map((l) => l.id);
  const { data: clicksRaw, error: clicksError } = await supabase
    .from("clicks")
    .select("link_id, clicked_at")
    .in("link_id", ids)
    .gte("clicked_at", startIso)
    .lte("clicked_at", endIso)
    .order("clicked_at", { ascending: true });

  if (clicksError) {
    return {
      links,
      clicks: [],
      error: `Could not load clicks: ${clicksError.message}`,
    };
  }

  return { links, clicks: (clicksRaw ?? []) as ClickRow[] };
}
