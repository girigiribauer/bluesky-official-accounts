import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/types/database";
import dotenv from "dotenv";

dotenv.config({ path: "./.env.local" });

const supabase = createClient<Database>(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!
);

const ENTRY_PER_BATCH = 7;
const REQUEST_PER_BATCH = 3;

(async () => {
  // 既存のテストデータ件数から今回のバッチ番号を決定
  const { count: entryCount } = await supabase
    .from("entry_submissions")
    .select("*", { count: "exact", head: true })
    .like("account_name", "[テスト]%");
  const { count: requestCount } = await supabase
    .from("request_submissions")
    .select("*", { count: "exact", head: true })
    .like("display_name", "[テスト]%");

  const batch = Math.max(
    Math.ceil((entryCount ?? 0) / ENTRY_PER_BATCH),
    Math.ceil((requestCount ?? 0) / REQUEST_PER_BATCH)
  ) + 1;
  const n = String(batch).padStart(3, "0");

  const { data: classifications, error: classificationError } = await supabase
    .from("classifications")
    .select("id, field_id, name");
  if (classificationError) {
    console.error("classifications の取得に失敗:", classificationError.message);
    process.exit(1);
  }
  const classificationId = (fieldId: string, name: string) => {
    const found = classifications.find((c) => c.field_id === fieldId && c.name === name);
    if (!found) {
      console.error(`分類が見つかりません: ${fieldId}/${name}`);
      process.exit(1);
    }
    return found.id;
  };

  const publishedDid = `did:plc:test-${n}-e7`;
  const { data: publishedAccount, error: accountError } = await supabase
    .from("accounts")
    .insert({ display_name: `[テスト] ${n} 公開済みの公的機関` })
    .select("id")
    .single();
  if (accountError) {
    console.error("accounts の挿入に失敗:", accountError.message);
    process.exit(1);
  }
  const { error: publishedError } = await supabase.from("entries").insert({
    account_id: publishedAccount.id,
    bluesky_did: publishedDid,
    bluesky_handle: `test-${n}-e7-old.bsky.social`,
    twitter_handle: `test_${n}_e7`,
    transition_status: "dual_active",
    approved_at: new Date().toISOString(),
  });
  if (publishedError) {
    console.error("entries の挿入に失敗:", publishedError.message);
    process.exit(1);
  }
  const { error: accountFieldError } = await supabase.from("account_fields").insert({
    account_id: publishedAccount.id,
    field_id: "public_infrastructure",
    classification_id: classificationId("public_infrastructure", "報道機関"),
  });
  if (accountFieldError) {
    console.error("account_fields の挿入に失敗:", accountFieldError.message);
    process.exit(1);
  }

  // entry_submissions: public_infrastructure 多め、tech・business 少なめ
  const entrySubmissions: Database["public"]["Tables"]["entry_submissions"]["Insert"][] = [
    {
      account_name: `[テスト] ${n} 公的機関A`,
      bluesky_did: `did:plc:test-${n}-e1`,
      bluesky_handle: `test-${n}-e1.bsky.social`,
      twitter_url: `https://x.com/test_${n}_e1`,
      field_id: "public_infrastructure",
      classification_id: classificationId("public_infrastructure", "報道機関"),
      transition_status: "dual_active",
      evidence: "公式サイトより確認",
    },
    {
      account_name: `[テスト] ${n} 公的機関B`,
      bluesky_did: `did:plc:test-${n}-e2`,
      bluesky_handle: `test-${n}-e2.bsky.social`,
      twitter_url: `https://x.com/test_${n}_e2`,
      field_id: "public_infrastructure",
      classification_id: classificationId("public_infrastructure", "報道機関"),
      transition_status: "migrated",
      evidence: "公式Xプロフィールにリンクあり",
    },
    {
      account_name: `[テスト] ${n} 公的機関C`,
      bluesky_did: `did:plc:test-${n}-e3`,
      bluesky_handle: `test-${n}-e3.bsky.social`,
      twitter_url: null,
      field_id: "public_infrastructure",
      transition_status: "account_created",
      evidence: null,
    },
    {
      account_name: `[テスト] ${n} テック企業A`,
      bluesky_did: `did:plc:test-${n}-e4`,
      bluesky_handle: `test-${n}-e4.bsky.social`,
      twitter_url: `https://x.com/test_${n}_e4`,
      field_id: "tech",
      classification_id: classificationId("tech", "プログラミング・OSS"),
      transition_status: "migrated",
      evidence: "公式サイトより確認",
    },
    {
      account_name: `[テスト] ${n} テック企業B`,
      bluesky_did: `did:plc:test-${n}-e5`,
      bluesky_handle: `test-${n}-e5.bsky.social`,
      twitter_url: `https://x.com/test_${n}_e5`,
      field_id: "tech",
      transition_status: "dual_active",
      evidence: null,
    },
    {
      account_name: `[テスト] ${n} ビジネス`,
      bluesky_did: `did:plc:test-${n}-e6`,
      bluesky_handle: `test-${n}-e6.bsky.social`,
      twitter_url: `https://x.com/test_${n}_e6`,
      field_id: "business",
      classification_id: classificationId("business", "金融・保険"),
      transition_status: "account_created",
      evidence: null,
    },
    {
      account_name: `[テスト] ${n} 公開済みの公的機関`,
      bluesky_did: publishedDid,
      bluesky_handle: `test-${n}-e7-new.bsky.social`,
      twitter_url: `https://x.com/test_${n}_e7`,
      field_id: "public_infrastructure",
      classification_id: classificationId("public_infrastructure", "報道機関"),
      transition_status: "migrated",
      evidence: "ハンドル変更の連絡あり",
    },
  ];

  // request_submissions: entertainment 多め、visual_arts 少なめ
  const requestSubmissions: Database["public"]["Tables"]["request_submissions"]["Insert"][] = [
    {
      display_name: `[テスト] ${n} 芸能A`,
      twitter_handle: `test_${n}_r1`,
      field_id: "entertainment",
    },
    {
      display_name: `[テスト] ${n} 芸能B`,
      twitter_handle: `test_${n}_r2`,
      field_id: "entertainment",
    },
    {
      display_name: `[テスト] ${n} イラスト`,
      twitter_handle: `test_${n}_r3`,
      field_id: "visual_arts",
    },
  ];

  const { data: entries, error: entryError } = await supabase
    .from("entry_submissions")
    .insert(entrySubmissions)
    .select("id, account_name");

  if (entryError) {
    console.error("entry_submissions の挿入に失敗:", entryError.message);
    process.exit(1);
  }
  console.log(`entry_submissions: ${entries.length} 件追加`);
  entries.forEach((e) => console.log(`  - ${e.account_name} (${e.id})`));

  const { data: requests, error: requestError } = await supabase
    .from("request_submissions")
    .insert(requestSubmissions)
    .select("id, display_name");

  if (requestError) {
    console.error("request_submissions の挿入に失敗:", requestError.message);
    process.exit(1);
  }
  console.log(`request_submissions: ${requests.length} 件追加`);
  requests.forEach((r) => console.log(`  - ${r.display_name} (${r.id})`));

  const { data: moderators, error: moderatorError } = await supabase.from("moderators").select("id");
  if (moderatorError || !moderators?.length) {
    console.error("moderators の取得に失敗:", moderatorError?.message ?? "モデレーターがいません");
    process.exit(1);
  }
  const hoursAgo = (h: number) => new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
  const activitySeeds: { action: string; hours: number; payload: Record<string, string | null> }[] = [
    { action: "approve", hours: 1, payload: { display_name: `[テスト] ${n} 承認済みの報道機関`, field_id: "public_infrastructure" } },
    { action: "reject", hours: 3, payload: { display_name: `[テスト] ${n} 却下した企業`, field_id: "business", submission_type: "entry", reason: "criteria", reason_note: null } },
    { action: "approve", hours: 20, payload: { display_name: `[テスト] ${n} 承認済みのテック企業`, field_id: "tech" } },
    { action: "edit", hours: 30, payload: { kind: "classification_rename", name: `[テスト] ${n} 改名した分類`, field_id: "public_infrastructure", via: "direct" } },
    { action: "reject", hours: 50, payload: { display_name: `[テスト] ${n} 重複していた芸能`, field_id: "entertainment", submission_type: "request", reason: "duplicate", reason_note: "同じアカウントの申請が先にあった" } },
    { action: "approve", hours: 75, payload: { display_name: `[テスト] ${n} 承認済みのイラスト`, field_id: "visual_arts" } },
  ];
  const { data: activities, error: activityError } = await supabase
    .from("activities")
    .insert(
      activitySeeds.map((a, i) => ({
        moderator_id: moderators[i % moderators.length].id,
        action: a.action,
        payload: a.payload,
        created_at: hoursAgo(a.hours),
      })),
    )
    .select("id");
  if (activityError) {
    console.error("activities の挿入に失敗:", activityError.message);
    process.exit(1);
  }
  console.log(`activities: ${activities.length} 件追加`);
})();
