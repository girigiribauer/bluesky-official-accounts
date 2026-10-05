export type SubmissionKind = "entry_new" | "entry_update" | "entry_add_field" | "request_new" | "request_to_entry";

export const SUBMISSION_KIND_LABELS: Record<SubmissionKind, string> = {
  entry_new: "移行アカウントの新規登録",
  request_new: "来て欲しいアカウントの新規登録",
  entry_update: "アカウント情報の更新",
  entry_add_field: "別分野への追加",
  request_to_entry: "来て欲しいからの移行",
};

const MARKS: Record<SubmissionKind, string> = {
  entry_new: "新規",
  request_to_entry: "新規",
  entry_update: "更新",
  entry_add_field: "更新",
  request_new: "来て欲しい",
};

const REVIEW_TITLES: Record<SubmissionKind, string> = {
  entry_new: "登録アカウントの新規レビュー",
  entry_update: "登録アカウントの更新レビュー",
  entry_add_field: "登録アカウントの別分野への追加レビュー",
  request_to_entry: "来て欲しいアカウントの移行レビュー",
  request_new: "来て欲しいアカウントの新規レビュー",
};

export function entryKind({
  fromRequest,
  published,
  publishedInField,
}: {
  fromRequest: boolean;
  published: boolean;
  publishedInField: boolean;
}): SubmissionKind {
  if (fromRequest) return "request_to_entry";
  if (published && publishedInField) return "entry_update";
  if (published) return "entry_add_field";
  return "entry_new";
}

export function submissionMark(kind: SubmissionKind): string {
  return MARKS[kind];
}

export function reviewTitle(kind: SubmissionKind): string {
  return REVIEW_TITLES[kind];
}
