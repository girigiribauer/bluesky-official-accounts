import { redirect } from "next/navigation";
import { Dashboard } from "src/components/ModerationDashboard";
import { ModalProvider } from "src/components/ModalProvider";
import { ModalContents } from "src/components/ModalContents";
import { getCurrentModerator } from "src/lib/auth";
import { getSupabaseClient } from "src/lib/supabaseClient";
import type { ReviewSubmission, RequestSubmission, Activity, FieldMembership, Classification } from "src/types/moderation";

async function getPendingEntrySubmissions(fieldIds: string[] | null): Promise<ReviewSubmission[]> {
  let query = getSupabaseClient()
    .from("entry_submissions")
    .select("*, classifications(id, name)");
  if (fieldIds) query = query.in("field_id", fieldIds);
  const { data } = await query.order("created_at", { ascending: false });
  const submissions = (data ?? []) as unknown as (ReviewSubmission & { existing_bluesky_handle: null })[];

  const dids = submissions.map((s) => s.bluesky_did).filter(Boolean);
  if (dids.length === 0) return submissions;

  const { data: existingEntries } = await getSupabaseClient()
    .from("entries")
    .select("bluesky_did, bluesky_handle")
    .in("bluesky_did", dids);

  const existingMap = new Map((existingEntries ?? []).map((e) => [e.bluesky_did, e.bluesky_handle]));

  return submissions.map((s) => ({
    ...s,
    existing_bluesky_handle: existingMap.get(s.bluesky_did) ?? null,
  }));
}

async function getPendingRequestSubmissions(fieldIds: string[] | null): Promise<RequestSubmission[]> {
  let query = getSupabaseClient()
    .from("request_submissions")
    .select("*");
  if (fieldIds) query = query.in("field_id", fieldIds);
  const { data } = await query.order("created_at", { ascending: false });
  return (data ?? []) as RequestSubmission[];
}

async function getRecentActivities(): Promise<Activity[]> {
  const { data } = await getSupabaseClient()
    .from("activities")
    .select("id, action, created_at, payload, moderators(handle, display_name)")
    .in("action", ["approve", "reject"])
    .order("created_at", { ascending: false })
    .limit(10);
  return (data ?? []) as Activity[];
}

async function getModeratorReviewFieldIds(moderatorId: string): Promise<(string | null)[]> {
  const { data } = await getSupabaseClient()
    .from("activities")
    .select("payload")
    .eq("moderator_id", moderatorId)
    .in("action", ["approve", "reject"]);
  return (data ?? []).map((a) => {
    const payload = a.payload as { field_id?: string } | null;
    return payload?.field_id ?? null;
  });
}

async function getFieldMemberships(): Promise<FieldMembership[]> {
  const { data } = await getSupabaseClient()
    .from("field_memberships")
    .select("moderator_id, field_id, moderators!inner(is_admin)");
  return (data ?? []) as FieldMembership[];
}

async function getAdminCount(): Promise<number> {
  const { count } = await getSupabaseClient()
    .from("moderators")
    .select("*", { count: "exact", head: true })
    .eq("is_admin", true);
  return count ?? 0;
}

async function getAllClassifications(): Promise<Classification[]> {
  const { data } = await getSupabaseClient()
    .from("classifications")
    .select("id, name, field_id");
  return (data ?? []) as Classification[];
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const moderator = await getCurrentModerator();
  if (!moderator) return null;

  let myFieldIds: string[] | null = null;
  if (!moderator.is_admin) {
    const { data: myMemberships } = await getSupabaseClient()
      .from("field_memberships")
      .select("field_id")
      .eq("moderator_id", moderator.id);

    if (!myMemberships || myMemberships.length === 0) {
      redirect("/moderation_beta/onboard");
    }
    myFieldIds = myMemberships.map((m) => m.field_id);
  }

  const [entrySubmissions, requestSubmissions, activities, moderatorReviewFieldIds, fieldMemberships, adminCount, classifications] =
    await Promise.all([
      getPendingEntrySubmissions(myFieldIds),
      getPendingRequestSubmissions(myFieldIds),
      getRecentActivities(),
      getModeratorReviewFieldIds(moderator.id),
      getFieldMemberships(),
      getAdminCount(),
      getAllClassifications(),
    ]);

  return (
    <ModalProvider>
      <Dashboard
        entrySubmissions={entrySubmissions}
        requestSubmissions={requestSubmissions}
        moderator={moderator}
        activities={activities}
        moderatorReviewFieldIds={moderatorReviewFieldIds}
        fieldMemberships={fieldMemberships}
        adminCount={adminCount}
        postCount={0}
        classifications={classifications}
      />
      {children}
      <ModalContents />
    </ModalProvider>
  );
}
