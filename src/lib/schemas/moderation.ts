import { z } from "zod";

// DB の CHECK 制約と合わせる（entries テーブル）
export const TRANSITION_STATUSES = [
  "unverified",
  "account_created",
  "dual_active",
  "migrated",
  "unknown",
] as const;

export const updateEntryNameSchema = z.object({
  name: z.string().trim().min(1, "アカウント名を入力してください").max(200),
});

export const updateEntryTwitterHandleSchema = z.object({
  handle: z.string().trim().max(200),
});

export const updateEntryBlueskyHandleSchema = z.object({
  handle: z.string().trim().min(1, "Bluesky ハンドルを入力してください").max(200),
});

export const updateEntryStatusSchema = z.object({
  status: z.enum(TRANSITION_STATUSES, { error: "ステータスを選択してください" }),
});

export const setEntryClassificationSchema = z.object({
  // 空文字は「未分類に戻す」を意味する
  classificationId: z.union([z.uuid("入力値が不正です"), z.literal("")]),
});

export const updateSubmissionTwitterUrlSchema = z.object({
  url: z.string().trim().refine(
    (v) => v === "" || /^https?:\/\/(x|twitter)\.com\/[A-Za-z0-9_]{1,15}(\/.*)?$/.test(v),
    "Twitter/X のURLを入力してください"
  ),
});

export const REJECT_REASON_LABELS = {
  criteria: "基準を満たさない",
  incorrect: "情報が正しくない",
  duplicate: "重複",
  other: "その他",
} as const;

export type RejectReason = keyof typeof REJECT_REASON_LABELS;

export const rejectReasonSchema = z
  .object({
    reason: z.enum(Object.keys(REJECT_REASON_LABELS) as [RejectReason, ...RejectReason[]], {
      error: "却下の理由を選んでください",
    }),
    note: z.string().trim().max(500),
  })
  .refine((v) => v.reason !== "other" || v.note.length > 0, {
    message: "その他のときは補足を書いてください",
  });

export const addEvidenceSchema = z.object({
  content: z.string().trim().min(1, "根拠を入力してください").max(2000),
});

// 分類整理（分類のCRUD）。
export const createClassificationSchema = z.object({
  fieldId: z.string().trim().min(1, "分野が不正です"),
  name: z.string().trim().min(1, "分類名を入力してください").max(100),
});

export const renameClassificationSchema = z.object({
  classificationId: z.uuid("入力値が不正です"),
  name: z.string().trim().min(1, "分類名を入力してください").max(100),
});

export const deleteClassificationSchema = z.object({
  classificationId: z.uuid("入力値が不正です"),
});

// 提案の承認・却下。note は却下時の任意メモ。
export const resolveProposalSchema = z.object({
  proposalId: z.uuid("入力値が不正です"),
  note: z.string().trim().max(500).optional(),
});
