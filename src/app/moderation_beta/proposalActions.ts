"use server";

import { revalidatePath } from "next/cache";
import { getCurrentModerator } from "src/lib/auth";
import { getFieldRole } from "src/lib/fieldRole";
import { getSupabaseClient } from "src/lib/supabaseClient";
import {
  createClassificationSchema,
  renameClassificationSchema,
  deleteClassificationSchema,
  resolveProposalSchema,
} from "src/lib/schemas/moderation";
import type { Result } from "src/types/result";
import type { Json } from "src/types/database";

type Supabase = ReturnType<typeof getSupabaseClient>;

// 分野内の役割。管理者は maintainer 相当。参加していなければ null。
async function roleInField(fieldId: string): Promise<"contributor" | "maintainer" | null> {
  const moderator = await getCurrentModerator();
  if (!moderator) return null;
  if (moderator.is_admin) return "maintainer";
  return getFieldRole(moderator.id, fieldId);
}

// --- 実際のCRUD（認可はしない。直接反映と承認時の両方から呼ぶ） ---

async function applyCreate(supabase: Supabase, fieldId: string, name: string) {
  return supabase.from("classifications").insert({ field_id: fieldId, name });
}

async function applyRename(supabase: Supabase, classificationId: string, name: string) {
  return supabase.from("classifications").update({ name }).eq("id", classificationId);
}

// 削除: 所属アカウントを未分類（null）に戻し、この分類を指す提案の参照も外してから分類を消す。
// （proposals.classification_id が FK なので、参照を外さないと削除がブロックされる）
async function applyDelete(supabase: Supabase, classificationId: string) {
  const { error: unassignErr } = await supabase
    .from("account_fields")
    .update({ classification_id: null })
    .eq("classification_id", classificationId);
  if (unassignErr) return { error: unassignErr };

  const { error: detachErr } = await supabase
    .from("proposals")
    .update({ classification_id: null })
    .eq("classification_id", classificationId);
  if (detachErr) return { error: detachErr };

  return supabase.from("classifications").delete().eq("id", classificationId);
}

async function logClassificationEdit(
  supabase: Supabase,
  moderatorId: string,
  payload: Json,
) {
  const { error } = await supabase.from("activities").insert({
    moderator_id: moderatorId,
    action: "edit",
    payload,
  });
  if (error) console.error("classification edit log failed:", error);
}

// --- 公開アクション ---

// 分類を作成する。maintainer/管理者は直接、contributor は提案として積む。
export async function createClassification(fieldId: string, name: string): Promise<Result> {
  const parsed = createClassificationSchema.safeParse({ fieldId, name });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "入力値が不正です" };

  const moderator = await getCurrentModerator();
  if (!moderator) return { ok: false, error: "ログインが必要です" };
  const role = await roleInField(parsed.data.fieldId);
  if (role === null) return { ok: false, error: "この分野の担当ではありません" };

  const supabase = getSupabaseClient();

  if (role === "maintainer") {
    const { error } = await applyCreate(supabase, parsed.data.fieldId, parsed.data.name);
    if (error) return { ok: false, error: "分類の作成に失敗しました" };
    await logClassificationEdit(supabase, moderator.id, {
      kind: "classification_create", field_id: parsed.data.fieldId, name: parsed.data.name, via: "direct",
    });
  } else {
    const { error } = await supabase.from("proposals").insert({
      field_id: parsed.data.fieldId, proposer_id: moderator.id, kind: "create", name: parsed.data.name,
    });
    if (error) return { ok: false, error: "提案の作成に失敗しました" };
  }
  revalidatePath("/moderation_beta");
  return { ok: true };
}

// 分類をリネームする。
export async function renameClassification(classificationId: string, name: string): Promise<Result> {
  const parsed = renameClassificationSchema.safeParse({ classificationId, name });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "入力値が不正です" };

  const moderator = await getCurrentModerator();
  if (!moderator) return { ok: false, error: "ログインが必要です" };

  const supabase = getSupabaseClient();
  const { data: cls } = await supabase
    .from("classifications").select("field_id").eq("id", parsed.data.classificationId).maybeSingle();
  if (!cls) return { ok: false, error: "分類が見つかりません" };

  const role = await roleInField(cls.field_id);
  if (role === null) return { ok: false, error: "この分野の担当ではありません" };

  if (role === "maintainer") {
    const { error } = await applyRename(supabase, parsed.data.classificationId, parsed.data.name);
    if (error) return { ok: false, error: "分類のリネームに失敗しました" };
    await logClassificationEdit(supabase, moderator.id, {
      kind: "classification_rename", field_id: cls.field_id, classification_id: parsed.data.classificationId, name: parsed.data.name, via: "direct",
    });
  } else {
    const { error } = await supabase.from("proposals").insert({
      field_id: cls.field_id, proposer_id: moderator.id, kind: "rename",
      classification_id: parsed.data.classificationId, name: parsed.data.name,
    });
    if (error) return { ok: false, error: "提案の作成に失敗しました" };
  }
  revalidatePath("/moderation_beta");
  return { ok: true };
}

// 分類を削除する（所属アカウントは未分類に戻る）。
export async function deleteClassification(classificationId: string): Promise<Result> {
  const parsed = deleteClassificationSchema.safeParse({ classificationId });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "入力値が不正です" };

  const moderator = await getCurrentModerator();
  if (!moderator) return { ok: false, error: "ログインが必要です" };

  const supabase = getSupabaseClient();
  const { data: cls } = await supabase
    .from("classifications").select("field_id").eq("id", parsed.data.classificationId).maybeSingle();
  if (!cls) return { ok: false, error: "分類が見つかりません" };

  const role = await roleInField(cls.field_id);
  if (role === null) return { ok: false, error: "この分野の担当ではありません" };

  if (role === "maintainer") {
    const { error } = await applyDelete(supabase, parsed.data.classificationId);
    if (error) return { ok: false, error: "分類の削除に失敗しました" };
    await logClassificationEdit(supabase, moderator.id, {
      kind: "classification_delete", field_id: cls.field_id, classification_id: parsed.data.classificationId, via: "direct",
    });
  } else {
    const { error } = await supabase.from("proposals").insert({
      field_id: cls.field_id, proposer_id: moderator.id, kind: "delete", classification_id: parsed.data.classificationId,
    });
    if (error) return { ok: false, error: "提案の作成に失敗しました" };
  }
  revalidatePath("/moderation_beta");
  return { ok: true };
}

// 提案を承認し、その分類CRUDを実行する（maintainer/管理者のみ）。
export async function approveProposal(proposalId: string): Promise<Result> {
  const parsed = resolveProposalSchema.safeParse({ proposalId });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "入力値が不正です" };

  const moderator = await getCurrentModerator();
  if (!moderator) return { ok: false, error: "ログインが必要です" };

  const supabase = getSupabaseClient();
  const { data: p } = await supabase
    .from("proposals")
    .select("id, field_id, proposer_id, kind, classification_id, name, status")
    .eq("id", proposalId)
    .maybeSingle();
  if (!p || p.status !== "pending") return { ok: false, error: "提案が見つかりません" };

  const role = await roleInField(p.field_id);
  if (role !== "maintainer") return { ok: false, error: "承認する権限がありません" };

  // 対象分類の存在チェック（古くなった提案を弾く）
  if ((p.kind === "rename" || p.kind === "delete") && p.classification_id) {
    const { data: exists } = await supabase.from("classifications").select("id").eq("id", p.classification_id).maybeSingle();
    if (!exists) return { ok: false, error: "対象の分類が見つかりません（状況が変わった可能性があります）" };
  }

  let error: { message: string } | null = null;
  if (p.kind === "create" && p.name) ({ error } = await applyCreate(supabase, p.field_id, p.name));
  else if (p.kind === "rename" && p.classification_id && p.name) ({ error } = await applyRename(supabase, p.classification_id, p.name));
  else if (p.kind === "delete" && p.classification_id) ({ error } = await applyDelete(supabase, p.classification_id));
  else return { ok: false, error: "提案の内容が不正です" };

  if (error) {
    console.error("approveProposal(apply) error:", error);
    return { ok: false, error: "反映に失敗しました" };
  }

  await logClassificationEdit(supabase, moderator.id, {
    kind: `classification_${p.kind}`, field_id: p.field_id, classification_id: p.classification_id, name: p.name, via: "proposal", proposal_id: p.id, proposer_id: p.proposer_id,
  });

  const { error: uerr } = await supabase
    .from("proposals")
    .update({ status: "approved", resolved_by: moderator.id, resolved_at: new Date().toISOString() })
    .eq("id", proposalId)
    .eq("status", "pending");
  if (uerr) return { ok: false, error: "提案の更新に失敗しました" };

  revalidatePath("/moderation_beta");
  return { ok: true };
}

// 提案を却下する（maintainer/管理者のみ）。note は任意メモ。
export async function rejectProposal(proposalId: string, note?: string): Promise<Result> {
  const parsed = resolveProposalSchema.safeParse({ proposalId, note });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "入力値が不正です" };

  const moderator = await getCurrentModerator();
  if (!moderator) return { ok: false, error: "ログインが必要です" };

  const supabase = getSupabaseClient();
  const { data: p } = await supabase.from("proposals").select("field_id, status").eq("id", proposalId).maybeSingle();
  if (!p || p.status !== "pending") return { ok: false, error: "提案が見つかりません" };

  const role = await roleInField(p.field_id);
  if (role !== "maintainer") return { ok: false, error: "却下する権限がありません" };

  const { error } = await supabase
    .from("proposals")
    .update({ status: "rejected", resolved_by: moderator.id, resolved_at: new Date().toISOString(), resolved_reason: parsed.data.note ?? null })
    .eq("id", proposalId)
    .eq("status", "pending");
  if (error) return { ok: false, error: "却下に失敗しました" };

  revalidatePath("/moderation_beta");
  return { ok: true };
}
