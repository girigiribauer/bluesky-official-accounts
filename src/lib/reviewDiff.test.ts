import { describe, it, expect } from "vitest";
import { diffRows, entryDiffFields, requestDiffFields } from "./reviewDiff";
import type { ReviewSubmission, RequestSubmission } from "src/types/moderation";

const entry: ReviewSubmission = {
  id: "e1",
  account_name: "新しい名前",
  bluesky_did: "did:plc:e1",
  bluesky_handle: "new.bsky.social",
  twitter_url: "https://x.com/same",
  field_id: "tech",
  transition_status: "migrated",
  evidence: "公式サイトより確認",
  classification_id: "c2",
  request_id: null,
  created_at: "2026-09-20T00:00:00Z",
  classifications: { id: "c2", name: "プログラミング・OSS" },
  existing: null,
  kind: "entry_new",
};

const published = {
  account_name: "古い名前",
  bluesky_handle: "old.bsky.social",
  twitter_handle: "same",
  transition_status: "dual_active",
  classification_name: "Webサービス",
};

const byKey = (fields: ReturnType<typeof entryDiffFields>) => Object.fromEntries(fields.map((f) => [f.key, f]));

describe("diffRows", () => {
  it("変更前の無い項目は「＋」の1行だけ", () => {
    expect(diffRows({ before: undefined, after: "a" })).toEqual([{ type: "plus", value: "a" }]);
  });

  it("変更前と同じ項目は「・」の1行だけ", () => {
    expect(diffRows({ before: "a", after: "a" })).toEqual([{ type: "same", value: "a" }]);
  });

  it("変更前と違う項目は「−」と「＋」の2行", () => {
    expect(diffRows({ before: "a", after: "b" })).toEqual([
      { type: "minus", value: "a" },
      { type: "plus", value: "b" },
    ]);
  });

  it("変更前が空で申請に値がある項目も「−」と「＋」の2行", () => {
    expect(diffRows({ before: null, after: "b" })).toEqual([
      { type: "minus", value: null },
      { type: "plus", value: "b" },
    ]);
  });
});

describe("entryDiffFields", () => {
  it("新規登録の申請は、どの項目にも変更前を持たない", () => {
    expect(entryDiffFields(entry).every((f) => f.before === undefined)).toBe(true);
  });

  it("情報の更新の申請は、根拠以外の項目に公開中の値を変更前として持つ", () => {
    const fields = byKey(entryDiffFields({ ...entry, kind: "entry_update", existing: published }));
    expect(fields.account_name.before).toBe("古い名前");
    expect(fields.bluesky_handle.before).toBe("old.bsky.social");
    expect(fields.twitter.before).toBe("same");
    expect(fields.transition_status.before).toBe("dual_active");
    expect(fields.classification.before).toBe("Webサービス");
    expect(fields.evidence.before).toBeUndefined();
  });

  it("別分野への追加の申請は、分類に変更前を持たない（その分野ではまだ分類が無いため）", () => {
    const fields = byKey(
      entryDiffFields({ ...entry, kind: "entry_add_field", existing: { ...published, classification_name: null } }),
    );
    expect(fields.classification.before).toBeUndefined();
    expect(fields.account_name.before).toBe("古い名前");
  });

  it("X のハンドルは申請の URL から取り出す", () => {
    expect(byKey(entryDiffFields(entry)).twitter.after).toBe("same");
  });

  it("分類の無い申請は、分類の値を持たない", () => {
    expect(byKey(entryDiffFields({ ...entry, classifications: null })).classification.after).toBeNull();
  });
});

describe("requestDiffFields", () => {
  const request: RequestSubmission = {
    id: "r1",
    display_name: "沖縄タイムス",
    twitter_handle: "theokinawatimes",
    field_id: "public_infrastructure",
    created_at: "2026-09-20T00:00:00Z",
  };

  it("来て欲しい申請は、名称と X だけを変更前なしで並べる", () => {
    expect(requestDiffFields(request)).toEqual([
      { key: "account_name", label: "アカウント名称", variant: "text", after: "沖縄タイムス" },
      { key: "twitter", label: "X/Twitter アカウント", variant: "xAccount", after: "theokinawatimes" },
    ]);
  });
});
