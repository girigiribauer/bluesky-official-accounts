import { FIELD_ID_LABELS } from "src/constants/fields";
import { REJECT_REASON_LABELS } from "src/lib/schemas/moderation";
import { SUBMISSION_KIND_LABELS, type SubmissionKind } from "src/lib/submissionKind";
import { TRANSITION_STATUS_LABELS, type TransitionStatus } from "src/models/TransitionStatus";
import type { Activity, ActivityAction, ClassificationEditKind, EntrySnapshot, PublishedEntry } from "src/types/moderation";

const CLASSIFICATION_EDIT_LABELS: Record<ClassificationEditKind, string> = {
  classification_create: "分類の作成",
  classification_rename: "分類名の変更",
  classification_delete: "分類の削除",
};

const KIND_LABELS: Record<SubmissionKind | ClassificationEditKind, string> = {
  ...SUBMISSION_KIND_LABELS,
  ...CLASSIFICATION_EDIT_LABELS,
};

const ACTION_LABELS: Record<ActivityAction, string> = {
  approve: "承認",
  reject: "却下",
  edit: "編集",
  migrate: "移行",
  promote: "昇格",
};

const ACTION_SENTENCES: Record<ActivityAction, string> = {
  approve: "の申請を承認しました",
  reject: "の申請を却下しました",
  edit: "を編集しました",
  migrate: "を移行しました",
  promote: "を昇格しました",
};

export function activityKindLabel(activity: Activity): string {
  const { kind } = activity.payload;
  return kind ? KIND_LABELS[kind] : ACTION_LABELS[activity.action];
}

export function activitySubject(activity: Activity): string {
  return activity.payload.display_name ?? activity.payload.name ?? "分類";
}

export function activitySentence(activity: Activity): string {
  return ACTION_SENTENCES[activity.action];
}

const handle = (value: string | null | undefined) => (value ? `@${value}` : "なし");
const fieldLabel = (fieldId: string | null | undefined) => (fieldId ? FIELD_ID_LABELS[fieldId] ?? fieldId : "なし");
const statusLabel = (status: string | null | undefined) =>
  status ? TRANSITION_STATUS_LABELS[status as TransitionStatus] ?? status : "なし";

function line(label: string, after: string, before?: string) {
  return before !== undefined && before !== after ? `${label}: ${before} → ${after}` : `${label}: ${after}`;
}

function entryLines(submission: EntrySnapshot, published: PublishedEntry | null | undefined): string[] {
  const p = published ?? undefined;
  const lines = [
    line("アカウント名称", submission.account_name, p?.account_name),
    line("Bluesky", handle(submission.bluesky_handle), p && handle(p.bluesky_handle)),
    line("X/Twitter", handle(submission.twitter_handle), p && handle(p.twitter_handle)),
    line("移行ステータス", statusLabel(submission.transition_status), p && statusLabel(p.transition_status)),
    `分野: ${fieldLabel(submission.field_id)}`,
    line("分類", submission.classification_name ?? "未分類", p && (p.classification_name ?? "未分類")),
  ];
  if (submission.evidence) lines.push(`根拠: ${submission.evidence}`);
  return lines;
}

export function activityDetails(activity: Activity): string[] {
  const { submission, published, field_id, name, reason, reason_note } = activity.payload;
  const lines: string[] = [];

  if (submission && "account_name" in submission) {
    lines.push(...entryLines(submission, published));
  } else if (submission) {
    lines.push(
      `アカウント名称: ${submission.display_name}`,
      `X/Twitter: ${handle(submission.twitter_handle)}`,
      `分野: ${fieldLabel(submission.field_id)}`,
    );
  } else if (field_id) {
    lines.push(`分野: ${fieldLabel(field_id)}`);
    if (name) lines.push(`分類: ${name}`);
  }

  if (reason) {
    lines.push(`却下の理由: ${REJECT_REASON_LABELS[reason]}${reason_note ? `（${reason_note}）` : ""}`);
  }

  return lines;
}
