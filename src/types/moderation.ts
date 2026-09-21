import type { TRANSITION_STATUSES } from "src/lib/schemas/moderation";

// ---------------------------------------------------------------------------
// モデレーション画面で使う型定義（JOIN を含むクエリ結果型を含む）
// ---------------------------------------------------------------------------

export type TransitionStatus = (typeof TRANSITION_STATUSES)[number];

export type ActivityAction = "migrate" | "approve" | "reject" | "edit" | "promote";

export type ReviewSubmission = {
  id: string;
  account_name: string;
  bluesky_did: string;
  bluesky_handle: string;
  twitter_url: string | null;
  field_id: string;
  transition_status: TransitionStatus;
  evidence: string | null;
  classification_id: string | null;
  request_id: string | null;
  created_at: string;
  classifications: { id: string; name: string } | null;
  existing_bluesky_handle: string | null;
};

export type RequestSubmission = {
  id: string;
  display_name: string;
  twitter_handle: string;
  field_id: string;
  created_at: string;
};

export type Classification = {
  id: string;
  name: string;
  field_id: string;
};

export type Activity = {
  id: string;
  action: ActivityAction;
  created_at: string;
  payload: { display_name?: string; account_id?: string; field_id?: string; submission_id?: string; submission_type?: string };
  moderators: { handle: string; display_name: string } | null;
};

export type FieldMembership = {
  moderator_id: string;
  field_id: string;
  moderators: { is_admin: boolean } | null;
};

// --- 分類整理（分類のCRUD）の提案（仮組UI用） ---

// 分類整理の操作種別
export type ProposalKind = "create" | "rename" | "delete";

// 保留中の変更要求（分類のCRUD）
export type PendingProposal = {
  id: string;
  field_id: string;
  kind: string; // ProposalKind
  classification_id: string | null;
  name: string | null;
  created_at: string;
  proposer: { display_name: string } | null;
  classification: { name: string } | null; // rename/delete の対象分類の現在名
};

// 現在のモデレーター自身の、分野ごとの役割
export type MyFieldRole = { field_id: string; role: string };
