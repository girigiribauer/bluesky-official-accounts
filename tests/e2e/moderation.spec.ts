import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { adminDb, signSessionToken, SESSION_COOKIE } from "./helpers";

const runId = Date.now();
const MOD_DID = `did:plc:e2emod${runId}`;
const APPROVE_DID = `did:plc:e2eapprove${runId}`;
const REJECT_DID = `did:plc:e2ereject${runId}`;
const EDIT_DID = `did:plc:e2eedit${runId}`;
const APPROVE_NAME = `[テスト] E2E承認対象${runId}`;
const REJECT_NAME = `[テスト] E2E却下対象${runId}`;
const EDIT_NAME = `[テスト] E2E編集対象${runId}`;
const REQUEST_NAME = `[テスト] E2E来て欲しい却下対象${runId}`;
const REQUEST_HANDLE = `e2e_req_${runId}`;

let moderatorId: string;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function loginWithSignedCookie(context: BrowserContext) {
  await context.addCookies([
    { name: SESSION_COOKIE, value: signSessionToken(MOD_DID), url: "http://127.0.0.1:15010" },
  ]);
}

async function openSubmission(page: Page, name: string) {
  await page.goto("/moderation_beta");
  const row = page.getByRole("link", { name: new RegExp(escape(name)) });
  await expect(row).toBeVisible();
  await row.click();
  await expect(page.getByRole("link", { name: "レビュー一覧へ戻る" })).toBeVisible();
  return row;
}

async function latestActivity(action: string) {
  const { data } = await adminDb()
    .from("activities")
    .select("payload")
    .eq("moderator_id", moderatorId)
    .eq("action", action)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();
  return data!.payload as Record<string, unknown>;
}

test.beforeAll(async () => {
  const db = adminDb();

  const { data: mod, error: modError } = await db
    .from("moderators")
    .insert({ did: MOD_DID, handle: "e2e-mod.bsky.social", display_name: "[テスト] E2Eモデレーター", is_admin: true })
    .select("id")
    .single();
  if (modError) throw modError;
  moderatorId = mod.id;

  const base = { field_id: "business", transition_status: "dual_active" };
  const { error: subError } = await db.from("entry_submissions").insert([
    { ...base, account_name: APPROVE_NAME, bluesky_did: APPROVE_DID, bluesky_handle: "e2e-approve.bsky.social" },
    { ...base, account_name: REJECT_NAME, bluesky_did: REJECT_DID, bluesky_handle: "e2e-reject.bsky.social" },
    { ...base, account_name: EDIT_NAME, bluesky_did: EDIT_DID, bluesky_handle: "e2e-edit.bsky.social" },
  ]);
  if (subError) throw subError;

  const { error: reqError } = await db
    .from("request_submissions")
    .insert({ display_name: REQUEST_NAME, twitter_handle: REQUEST_HANDLE, field_id: "business" });
  if (reqError) throw reqError;
});

test.afterAll(async () => {
  const db = adminDb();

  const { data: entry } = await db.from("entries").select("account_id").eq("bluesky_did", APPROVE_DID).maybeSingle();
  if (entry?.account_id) {
    await db.from("evidences").delete().eq("account_id", entry.account_id);
    await db.from("account_fields").delete().eq("account_id", entry.account_id);
    await db.from("entries").delete().eq("account_id", entry.account_id);
    await db.from("requests").delete().eq("account_id", entry.account_id);
    await db.from("accounts").delete().eq("id", entry.account_id);
  }
  await db.from("activities").delete().eq("moderator_id", moderatorId);
  await db.from("entry_submissions").delete().in("bluesky_did", [APPROVE_DID, REJECT_DID, EDIT_DID]);
  await db.from("request_submissions").delete().eq("twitter_handle", REQUEST_HANDLE);
  await db.from("field_memberships").delete().eq("moderator_id", moderatorId);
  await db.from("moderators").delete().eq("id", moderatorId);
});

test.beforeEach(async ({ context }) => {
  await loginWithSignedCookie(context);
});

test.describe("レビューフロー（承認・却下・編集）", () => {
  test("申請を開いて承認すると、公開リストに追加され一覧から消える", async ({ page }) => {
    const row = await openSubmission(page, APPROVE_NAME);

    await page.getByRole("button", { name: "承認・公開する" }).click();

    await expect(page.getByRole("link", { name: "レビュー一覧へ戻る" })).toBeHidden();
    await expect(row).toBeHidden();

    const { data: entry } = await adminDb()
      .from("entries")
      .select("bluesky_handle, transition_status, approved_at")
      .eq("bluesky_did", APPROVE_DID)
      .single();
    expect(entry?.bluesky_handle).toBe("e2e-approve.bsky.social");
    expect(entry?.approved_at).not.toBeNull();

    const payload = await latestActivity("approve");
    expect(payload.kind).toBe("entry_new");
  });

  test("理由を選んで却下すると、一覧から消え、理由が記録に残る", async ({ page }) => {
    const row = await openSubmission(page, REJECT_NAME);

    await page.getByRole("button", { name: "却下する" }).click();
    const dialog = page.locator("div").filter({ has: page.getByRole("heading", { name: "申請を却下する" }) }).last();
    const confirm = dialog.getByRole("button", { name: "却下する" });
    await expect(confirm).toBeDisabled();

    await dialog.getByLabel("その他").check();
    await confirm.click();
    await expect(dialog.getByText("その他のときは補足を書いてください")).toBeVisible();

    await dialog.getByLabel("情報が正しくない").check();
    await dialog.getByLabel("補足").fill("ハンドルが別人");
    await confirm.click();

    await expect(page.getByRole("link", { name: "レビュー一覧へ戻る" })).toBeHidden();
    await expect(row).toBeHidden();

    const { data: gone } = await adminDb().from("entry_submissions").select("id").eq("bluesky_did", REJECT_DID).maybeSingle();
    expect(gone).toBeNull();

    const payload = await latestActivity("reject");
    expect(payload.reason).toBe("incorrect");
    expect(payload.reason_note).toBe("ハンドルが別人");
    expect(payload.kind).toBe("entry_new");
  });

  test("来て欲しい申請を理由を選んで却下すると、一覧から消え、理由が記録に残る", async ({ page }) => {
    const row = await openSubmission(page, REQUEST_NAME);

    await page.getByRole("button", { name: "却下する" }).click();
    const dialog = page.locator("div").filter({ has: page.getByRole("heading", { name: "申請を却下する" }) }).last();
    await dialog.getByLabel("重複").check();
    await dialog.getByRole("button", { name: "却下する" }).click();

    await expect(page.getByRole("link", { name: "レビュー一覧へ戻る" })).toBeHidden();
    await expect(row).toBeHidden();

    await expect.poll(async () => (await latestActivity("reject")).reason).toBe("duplicate");
    expect((await latestActivity("reject")).kind).toBe("request_new");
  });

  test("項目を鉛筆から編集して保存すると、申請の内容が書き換わる", async ({ page }) => {
    await openSubmission(page, EDIT_NAME);

    await page.getByRole("button", { name: "アカウント名称を編集" }).click();
    const input = page.getByRole("textbox", { name: "アカウント名称" });
    await input.fill(`${EDIT_NAME} 修正後`);
    await input.press("Enter");

    await expect(page.getByText(`${EDIT_NAME} 修正後`)).toBeVisible();

    const { data } = await adminDb().from("entry_submissions").select("account_name").eq("bluesky_did", EDIT_DID).single();
    expect(data?.account_name).toBe(`${EDIT_NAME} 修正後`);
  });
});
