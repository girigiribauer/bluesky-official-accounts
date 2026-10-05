import { describe, it, expect } from "vitest";
import { matchesActivity, filterActivities, activityUsers } from "./activityFilters";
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

describe("matchesActivity", () => {
  const a = activity({ payload: { display_name: "京都民俗学会", kind: "entry_new", submission: entrySubmission } });

  it("文字列が空なら常に当てはまる", () => {
    expect(matchesActivity(a, "")).toBe(true);
  });

  it("アカウントの名前に含まれていれば当てはまる", () => {
    expect(matchesActivity(a, "民俗")).toBe(true);
  });

  it("種別の表示名に含まれていれば当てはまる", () => {
    expect(matchesActivity(a, "新規登録")).toBe(true);
  });

  it("詳細の項目に含まれていれば当てはまる", () => {
    expect(matchesActivity(a, "kyoto_minzoku")).toBe(true);
  });

  it("操作した人のハンドルに含まれていれば当てはまる", () => {
    expect(matchesActivity(a, "girigiri")).toBe(true);
  });

  it("大文字小文字を区別しない", () => {
    expect(matchesActivity(a, "KYOTO")).toBe(true);
  });

  it("どこにも含まれなければ当てはまらない", () => {
    expect(matchesActivity(a, "存在しない言葉")).toBe(false);
  });
});

describe("filterActivities", () => {
  const byG = activity({ id: "g", payload: { display_name: "京都民俗学会" } });
  const byO = activity({
    id: "o",
    payload: { display_name: "沖縄タイムス" },
    moderators: { handle: "official-accounts.bsky.social", display_name: "移行まとめ" },
  });

  it("ユーザーを選ぶと、その人の記録だけを残す", () => {
    expect(filterActivities([byG, byO], { text: "", user: "official-accounts.bsky.social" })).toEqual([byO]);
  });

  it("ユーザーを選ばなければ、全員の記録を残す", () => {
    expect(filterActivities([byG, byO], { text: "", user: "" })).toEqual([byG, byO]);
  });

  it("ユーザーと文字列の両方を指定すると、両方に当てはまる記録だけを残す", () => {
    expect(filterActivities([byG, byO], { text: "京都", user: "official-accounts.bsky.social" })).toEqual([]);
  });
});

describe("activityUsers", () => {
  it("記録に出てくる操作した人を、重複なく出てきた順に返す", () => {
    const g = activity({ id: "1" });
    const o = activity({ id: "2", moderators: { handle: "o.bsky.social", display_name: "O" } });
    expect(activityUsers([g, o, g])).toEqual([
      { handle: "girigiribauer.com", name: "girigiribauer" },
      { handle: "o.bsky.social", name: "O" },
    ]);
  });

  it("操作した人が分からない記録は数えない", () => {
    expect(activityUsers([activity({ moderators: null })])).toEqual([]);
  });
});
