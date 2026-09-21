/**
 * 統合テスト: 分類整理（分類のCRUD）の提案 → 承認/却下フロー
 *
 * 実際のローカル Supabase DB に対して動作する。
 * getCurrentModerator はテストごとに差し替え、役割（contributor / maintainer）や未参加を切り替える。
 *
 * 前提: supabase start でローカル DB が起動し、proposals テーブル（分類CRUD版）が適用済みであること。
 */
import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "src/types/database";

config({ path: ".env.local" });

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("src/lib/auth", () => ({ getCurrentModerator: vi.fn() }));

const { getCurrentModerator } = await import("src/lib/auth");
const { createClassification, renameClassification, deleteClassification, approveProposal, rejectProposal } =
  await import("src/app/moderation_beta/proposalActions");

function db() {
  return createClient<Database>(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
}

const FIELD_ID = "business";
const runId = Date.now();
const PREFIX = `[テスト分類整理${runId}]`;

let contributorId: string;
let maintainerId: string;
let strangerId: string;

function actAs(id: string, is_admin = false) {
  vi.mocked(getCurrentModerator).mockResolvedValue({
    id, did: `did:plc:test${id}`, handle: "test", display_name: "test", is_admin, avatar: null, created_at: "2026-01-01T00:00:00Z",
  });
}

async function classificationsInField() {
  const { data } = await db().from("classifications").select("id, name").eq("field_id", FIELD_ID).like("name", `${PREFIX}%`);
  return data ?? [];
}

beforeAll(async () => {
  const supabase = db();
  const insMod = async (suffix: string) => {
    const { data, error } = await supabase
      .from("moderators")
      .insert({ did: `did:plc:cls${runId}${suffix}`, handle: `[テスト]cls${suffix}`, display_name: "[テスト]分類整理", is_admin: false })
      .select("id").single();
    if (error) throw error;
    return data.id;
  };
  contributorId = await insMod("c");
  maintainerId = await insMod("m");
  strangerId = await insMod("s");

  await supabase.from("field_memberships").insert([
    { moderator_id: contributorId, field_id: FIELD_ID, role: "contributor" },
    { moderator_id: maintainerId, field_id: FIELD_ID, role: "maintainer" },
  ]);
});

afterAll(async () => {
  const supabase = db();
  const clsIds = (await classificationsInField()).map((c) => c.id);
  await supabase.from("proposals").delete().in("proposer_id", [contributorId, maintainerId, strangerId]);
  if (clsIds.length) {
    await supabase.from("account_fields").delete().in("classification_id", clsIds);
    await supabase.from("classifications").delete().in("id", clsIds);
  }
  await supabase.from("activities").delete().in("moderator_id", [contributorId, maintainerId, strangerId]);
  await supabase.from("field_memberships").delete().in("moderator_id", [contributorId, maintainerId, strangerId]);
  await supabase.from("moderators").delete().in("id", [contributorId, maintainerId, strangerId]);
});

describe("分類整理（分類CRUD）の提案フロー", () => {
  it("未参加の人は分類を作成できない", async () => {
    actAs(strangerId);
    const res = await createClassification(FIELD_ID, `${PREFIX}拒否`);
    expect(res.ok).toBe(false);
    expect((await classificationsInField()).some((c) => c.name === `${PREFIX}拒否`)).toBe(false);
  });

  it("contributor の作成は提案として積まれ、まだ分類は増えない", async () => {
    actAs(contributorId);
    const res = await createClassification(FIELD_ID, `${PREFIX}新設`);
    expect(res.ok).toBe(true);

    const { data: proposals } = await db().from("proposals").select("id, kind, name, status").eq("proposer_id", contributorId).eq("status", "pending");
    expect(proposals).toHaveLength(1);
    expect(proposals![0].kind).toBe("create");
    expect(proposals![0].name).toBe(`${PREFIX}新設`);

    expect((await classificationsInField()).some((c) => c.name === `${PREFIX}新設`)).toBe(false);
  });

  it("contributor は承認できない", async () => {
    const { data: p } = await db().from("proposals").select("id").eq("proposer_id", contributorId).eq("status", "pending").single();
    actAs(contributorId);
    const res = await approveProposal(p!.id);
    expect(res.ok).toBe(false);
  });

  it("maintainer が承認すると分類が作られる", async () => {
    const { data: p } = await db().from("proposals").select("id").eq("proposer_id", contributorId).eq("status", "pending").single();
    actAs(maintainerId);
    const res = await approveProposal(p!.id);
    expect(res.ok).toBe(true);
    expect((await classificationsInField()).some((c) => c.name === `${PREFIX}新設`)).toBe(true);
  });

  it("maintainer はリネームを直接反映できる", async () => {
    const created = (await classificationsInField()).find((c) => c.name === `${PREFIX}新設`)!;
    actAs(maintainerId);
    const res = await renameClassification(created.id, `${PREFIX}改名後`);
    expect(res.ok).toBe(true);
    const { data } = await db().from("classifications").select("name").eq("id", created.id).single();
    expect(data!.name).toBe(`${PREFIX}改名後`);
  });

  it("maintainer が削除を承認すると分類が消え、所属アカウントは未分類に戻る", async () => {
    const supabase = db();
    // 削除対象の分類とそこに属するアカウントを用意
    const { data: cls } = await supabase.from("classifications").insert({ field_id: FIELD_ID, name: `${PREFIX}削除対象` }).select("id").single();
    const { data: acc } = await supabase.from("accounts").insert({ display_name: `${PREFIX}所属アカウント` }).select("id").single();
    await supabase.from("account_fields").insert({ account_id: acc!.id, field_id: FIELD_ID, classification_id: cls!.id });

    // contributor が削除を依頼
    actAs(contributorId);
    const proposeRes = await deleteClassification(cls!.id);
    expect(proposeRes.ok).toBe(true);
    // まだ分類は残っている
    expect((await supabase.from("classifications").select("id").eq("id", cls!.id).maybeSingle()).data).not.toBeNull();

    // maintainer が承認
    const { data: p } = await supabase.from("proposals").select("id").eq("classification_id", cls!.id).eq("status", "pending").single();
    actAs(maintainerId);
    const approveRes = await approveProposal(p!.id);
    expect(approveRes.ok).toBe(true);

    // 分類が消え、アカウントは未分類（null）に戻る
    expect((await supabase.from("classifications").select("id").eq("id", cls!.id).maybeSingle()).data).toBeNull();
    const { data: af } = await supabase.from("account_fields").select("classification_id").eq("account_id", acc!.id).eq("field_id", FIELD_ID).single();
    expect(af!.classification_id).toBeNull();

    // 後片付け
    await supabase.from("account_fields").delete().eq("account_id", acc!.id);
    await supabase.from("accounts").delete().eq("id", acc!.id);
  });

  it("maintainer は提案を却下でき、反映されずメモが残る", async () => {
    actAs(contributorId);
    await createClassification(FIELD_ID, `${PREFIX}却下される`);
    const { data: p } = await db().from("proposals").select("id").eq("proposer_id", contributorId).eq("status", "pending").eq("name", `${PREFIX}却下される`).single();

    actAs(maintainerId);
    const res = await rejectProposal(p!.id, "テスト: 不要");
    expect(res.ok).toBe(true);

    const { data: resolved } = await db().from("proposals").select("status, resolved_reason").eq("id", p!.id).single();
    expect(resolved!.status).toBe("rejected");
    expect(resolved!.resolved_reason).toBe("テスト: 不要");
    expect((await classificationsInField()).some((c) => c.name === `${PREFIX}却下される`)).toBe(false);
  });
});
