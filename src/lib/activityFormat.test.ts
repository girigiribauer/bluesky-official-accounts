import { describe, it, expect } from "vitest";
import { activityKindLabel, activitySubject, activitySentence, activityDetails } from "./activityFormat";
import type { Activity } from "src/types/moderation";

function activity(overrides: Partial<Activity>): Activity {
  return {
    id: "a1",
    action: "approve",
    created_at: "2026-09-27T00:00:00Z",
    payload: {},
    moderators: { handle: "girigiribauer.com", display_name: "girigiribauer" },
    ...overrides,
  };
}

const entrySubmission = {
  account_name: "京都民俗学会",
  bluesky_did: "did:plc:x",
  bluesky_handle: "kyoto-minzoku.bsky.social",
  twitter_handle: "kyoto_minzoku",
  transition_status: "migrated",
  field_id: "public_infrastructure",
  classification_name: "大学・研究機関",
  evidence: "学会公式サイトからリンクを確認",
};

describe("activityKindLabel", () => {
  it.each([
    ["entry_new", "移行アカウントの新規登録"],
    ["request_new", "来て欲しいアカウントの新規登録"],
    ["entry_update", "アカウント情報の更新"],
    ["entry_add_field", "別分野への追加"],
    ["request_to_entry", "来て欲しいからの移行"],
  ] as const)("種別が %s の記録は「%s」と表示する", (kind, label) => {
    expect(activityKindLabel(activity({ payload: { kind } }))).toBe(label);
  });

  it.each([
    ["approve", "承認"],
    ["reject", "却下"],
    ["edit", "編集"],
  ] as const)("種別が記録されていない古い %s の記録は「%s」と表示する", (action, label) => {
    expect(activityKindLabel(activity({ action }))).toBe(label);
  });

  it.each([
    ["classification_create", "分類の作成"],
    ["classification_rename", "分類名の変更"],
    ["classification_delete", "分類の削除"],
  ] as const)("種別が %s の記録は「%s」と表示する", (kind, label) => {
    expect(activityKindLabel(activity({ action: "edit", payload: { kind } }))).toBe(label);
  });
});

describe("activitySubject", () => {
  it("申請の記録は、アカウントの名前を対象にする", () => {
    expect(activitySubject(activity({ payload: { display_name: "京都民俗学会" } }))).toBe("京都民俗学会");
  });

  it("分類の作成・改名の記録は、分類の名前を対象にする", () => {
    expect(activitySubject(activity({ action: "edit", payload: { kind: "classification_create", name: "報道機関" } }))).toBe("報道機関");
  });

  it("分類の削除の記録は、名前が残っていないので「分類」を対象にする", () => {
    expect(activitySubject(activity({ action: "edit", payload: { kind: "classification_delete" } }))).toBe("分類");
  });
});

describe("activitySentence", () => {
  it("承認の記録は「の申請を承認しました」と表示する", () => {
    expect(activitySentence(activity({ action: "approve" }))).toBe("の申請を承認しました");
  });

  it("却下の記録は「の申請を却下しました」と表示する", () => {
    expect(activitySentence(activity({ action: "reject" }))).toBe("の申請を却下しました");
  });

  it("編集の記録は「を編集しました」と表示し、却下とは表示しない", () => {
    const sentence = activitySentence(activity({ action: "edit" }));
    expect(sentence).toBe("を編集しました");
    expect(sentence).not.toContain("却下");
  });
});

describe("activityDetails", () => {
  it("登録申請の記録は全項目を並べる", () => {
    const lines = activityDetails(activity({ payload: { kind: "entry_new", submission: entrySubmission } }));
    expect(lines).toEqual([
      "アカウント名称: 京都民俗学会",
      "Bluesky: @kyoto-minzoku.bsky.social",
      "X/Twitter: @kyoto_minzoku",
      "移行ステータス: Bluesky 完全移行",
      "分野: 公的機関・社会インフラ",
      "分類: 大学・研究機関",
      "根拠: 学会公式サイトからリンクを確認",
    ]);
  });

  it("X のハンドルが無い登録申請は「X/Twitter: なし」と表示する", () => {
    const lines = activityDetails(activity({ payload: { submission: { ...entrySubmission, twitter_handle: null } } }));
    expect(lines).toContain("X/Twitter: なし");
  });

  it("分類が無い登録申請は「分類: 未分類」と表示する", () => {
    const lines = activityDetails(activity({ payload: { submission: { ...entrySubmission, classification_name: null } } }));
    expect(lines).toContain("分類: 未分類");
  });

  it("根拠が無い登録申請は根拠の行を出さない", () => {
    const lines = activityDetails(activity({ payload: { submission: { ...entrySubmission, evidence: null } } }));
    expect(lines.some((l) => l.startsWith("根拠:"))).toBe(false);
  });

  it("来て欲しい申請の記録は名称・X・分野を並べる", () => {
    const lines = activityDetails(
      activity({
        payload: {
          kind: "request_new",
          submission: { display_name: "沖縄タイムス", twitter_handle: "theokinawatimes", field_id: "public_infrastructure" },
        },
      }),
    );
    expect(lines).toEqual(["アカウント名称: 沖縄タイムス", "X/Twitter: @theokinawatimes", "分野: 公的機関・社会インフラ"]);
  });

  it("却下の記録は、理由と補足を最後の行に出す", () => {
    const lines = activityDetails(
      activity({ action: "reject", payload: { field_id: "business", reason: "duplicate", reason_note: "先に申請あり" } }),
    );
    expect(lines).toEqual(["分野: 企業・ブランド・サービス", "却下の理由: 重複（先に申請あり）"]);
  });

  it("補足の無い却下の記録は、理由だけを出して括弧を付けない", () => {
    const lines = activityDetails(activity({ action: "reject", payload: { reason: "criteria", reason_note: null } }));
    expect(lines).toEqual(["却下の理由: 基準を満たさない"]);
  });

  it("情報の更新の記録は、変わった項目を「変更前 → 変更後」で出し、変わらない項目は値だけを出す", () => {
    const lines = activityDetails(
      activity({
        payload: {
          kind: "entry_update",
          submission: entrySubmission,
          published: {
            account_name: "旧 京都民俗学会",
            bluesky_handle: "kyoto-minzoku.bsky.social",
            twitter_handle: "kyoto_minzoku",
            transition_status: "dual_active",
            classification_name: "大学・研究機関",
          },
        },
      }),
    );
    expect(lines).toContain("アカウント名称: 旧 京都民俗学会 → 京都民俗学会");
    expect(lines).toContain("移行ステータス: 両方運用中 → Bluesky 完全移行");
    expect(lines).toContain("Bluesky: @kyoto-minzoku.bsky.social");
    expect(lines).toContain("分類: 大学・研究機関");
  });

  it("分類の編集の記録は、分野と分類の名前を出す", () => {
    const lines = activityDetails(
      activity({ action: "edit", payload: { kind: "classification_rename", field_id: "tech", name: "OSS" } }),
    );
    expect(lines).toEqual(["分野: IT・テック・Web", "分類: OSS"]);
  });

  it("全項目が記録されていない古い記録は、分野だけを出す", () => {
    expect(activityDetails(activity({ payload: { display_name: "古い記録", field_id: "tech" } }))).toEqual([
      "分野: IT・テック・Web",
    ]);
  });
});

