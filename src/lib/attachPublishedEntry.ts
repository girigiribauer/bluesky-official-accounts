import { entryKind, type SubmissionKind } from "src/lib/submissionKind";
import type { PublishedEntry } from "src/types/moderation";

export const PUBLISHED_ENTRY_SELECT =
  "bluesky_did, bluesky_handle, twitter_handle, transition_status, accounts(display_name, account_fields(field_id, classifications(name)))";

export type PublishedRow = {
  bluesky_did: string;
  bluesky_handle: string;
  twitter_handle: string | null;
  transition_status: string;
  accounts: {
    display_name: string;
    account_fields: { field_id: string; classifications: { name: string } | null }[];
  } | null;
};

export function attachPublishedEntry<T extends { bluesky_did: string; field_id: string; request_id: string | null }>(
  submissions: T[],
  publishedRows: PublishedRow[],
): (T & { existing: PublishedEntry | null; kind: SubmissionKind })[] {
  const publishedByDid = new Map(publishedRows.map((row) => [row.bluesky_did, row]));

  return submissions.map((s) => {
    const published = publishedByDid.get(s.bluesky_did);
    const accountField = published?.accounts?.account_fields.find((f) => f.field_id === s.field_id);
    const kind = entryKind({
      fromRequest: s.request_id !== null,
      published: published !== undefined,
      publishedInField: accountField !== undefined,
    });
    if (!published) return { ...s, existing: null, kind };
    return {
      ...s,
      kind,
      existing: {
        account_name: published.accounts?.display_name ?? "",
        bluesky_handle: published.bluesky_handle,
        twitter_handle: published.twitter_handle,
        transition_status: published.transition_status,
        classification_name: accountField?.classifications?.name ?? null,
      },
    };
  });
}
