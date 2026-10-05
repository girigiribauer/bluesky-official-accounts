import { extractTwitterHandle } from "src/lib/twitterUrl";
import type { ReviewSubmission, RequestSubmission } from "src/types/moderation";

export type DiffVariant = "text" | "xAccount" | "blueskyAccount" | "transition" | "classification" | "multitext";

export type DiffKey = "account_name" | "bluesky_handle" | "twitter" | "transition_status" | "classification" | "evidence";

export type DiffField = {
  key: DiffKey;
  label: string;
  variant: DiffVariant;
  before?: string | null;
  after: string | null;
};

export type DiffRowType = "minus" | "plus" | "same";

export type DiffRow = { type: DiffRowType; value: string | null };

export function diffRows({ before, after }: { before?: string | null; after: string | null }): DiffRow[] {
  if (before === undefined) return [{ type: "plus", value: after }];
  if (before === after) return [{ type: "same", value: after }];
  return [
    { type: "minus", value: before },
    { type: "plus", value: after },
  ];
}

export function entryDiffFields(s: ReviewSubmission): DiffField[] {
  const p = s.existing ?? undefined;
  const classificationBefore = p && s.kind !== "entry_add_field" ? p.classification_name : undefined;
  return [
    { key: "account_name", label: "アカウント名称", variant: "text", before: p?.account_name, after: s.account_name },
    {
      key: "bluesky_handle",
      label: "Bluesky アカウント",
      variant: "blueskyAccount",
      before: p?.bluesky_handle,
      after: s.bluesky_handle,
    },
    {
      key: "twitter",
      label: "X/Twitter アカウント",
      variant: "xAccount",
      before: p ? p.twitter_handle : undefined,
      after: s.twitter_url ? extractTwitterHandle(s.twitter_url) : null,
    },
    {
      key: "transition_status",
      label: "移行ステータス",
      variant: "transition",
      before: p?.transition_status,
      after: s.transition_status,
    },
    {
      key: "classification",
      label: "分類",
      variant: "classification",
      before: classificationBefore,
      after: s.classifications?.name ?? null,
    },
    { key: "evidence", label: "根拠", variant: "multitext", after: s.evidence },
  ];
}

export function requestDiffFields(s: RequestSubmission): DiffField[] {
  return [
    { key: "account_name", label: "アカウント名称", variant: "text", after: s.display_name },
    { key: "twitter", label: "X/Twitter アカウント", variant: "xAccount", after: s.twitter_handle },
  ];
}
