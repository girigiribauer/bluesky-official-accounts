import { FIELD_ID_LABELS } from "src/constants/fields";
import { submissionMark } from "src/lib/submissionKind";
import { extractTwitterHandle } from "src/lib/twitterUrl";
import type { ReviewSubmission, RequestSubmission } from "src/types/moderation";

export type ReviewRow = {
  id: string;
  href: string;
  fieldId: string;
  category: string;
  mark: string;
  name: string;
  twitterHandle: string | null;
  blueskyHandle?: string;
};

export type CategoryGroup = { label: string; rows: ReviewRow[] };

export type FieldGroup = { fieldId: string; groups: CategoryGroup[] };

const UNCLASSIFIED = "未分類";

const FIELD_ORDER = Object.keys(FIELD_ID_LABELS);

const fieldOrder = (fieldId: string) => {
  const index = FIELD_ORDER.indexOf(fieldId);
  return index === -1 ? FIELD_ORDER.length : index;
};

export function entryRows(entries: ReviewSubmission[], getHref: (id: string) => string): ReviewRow[] {
  return entries.map((s) => ({
    id: s.id,
    href: getHref(s.id),
    fieldId: s.field_id,
    category: s.classifications?.name ?? UNCLASSIFIED,
    mark: submissionMark(s.kind),
    name: s.account_name,
    twitterHandle: s.twitter_url ? extractTwitterHandle(s.twitter_url) : null,
    blueskyHandle: s.bluesky_handle,
  }));
}

export function requestRows(requests: RequestSubmission[], getHref: (id: string) => string): ReviewRow[] {
  return requests.map((r) => ({
    id: r.id,
    href: getHref(r.id),
    fieldId: r.field_id,
    category: UNCLASSIFIED,
    mark: submissionMark("request_new"),
    name: r.display_name,
    twitterHandle: r.twitter_handle,
  }));
}

export function groupRows(rows: ReviewRow[]): FieldGroup[] {
  const fields = new Map<string, Map<string, ReviewRow[]>>();
  for (const row of rows) {
    const groups = fields.get(row.fieldId) ?? new Map<string, ReviewRow[]>();
    groups.set(row.category, [...(groups.get(row.category) ?? []), row]);
    fields.set(row.fieldId, groups);
  }
  return [...fields.entries()]
    .sort(([a], [b]) => fieldOrder(a) - fieldOrder(b))
    .map(([fieldId, groups]) => ({
      fieldId,
      groups: [...groups.entries()]
        .sort(([a], [b]) => Number(a === UNCLASSIFIED) - Number(b === UNCLASSIFIED))
        .map(([label, rows]) => ({ label, rows })),
    }));
}
