import { describe, it, expect } from "vitest";
import { attachPublishedEntry, type PublishedRow } from "./attachPublishedEntry";

const submission = {
  id: "s1",
  account_name: "新しい名前",
  bluesky_did: "did:plc:a",
  bluesky_handle: "new.bsky.social",
  twitter_url: "https://x.com/a",
  field_id: "tech",
  transition_status: "migrated" as const,
  evidence: null,
  classification_id: null,
  request_id: null,
  created_at: "2026-09-20T00:00:00Z",
  classifications: null,
};

const published: PublishedRow = {
  bluesky_did: "did:plc:a",
  bluesky_handle: "old.bsky.social",
  twitter_handle: "a",
  transition_status: "dual_active",
  accounts: {
    display_name: "古い名前",
    account_fields: [{ field_id: "tech", classifications: { name: "プログラミング・OSS" } }],
  },
};

describe("attachPublishedEntry", () => {
  it("公開されていないアカウントの申請は、公開中の内容を持たず新規登録になる", () => {
    const [result] = attachPublishedEntry([submission], []);
    expect(result.existing).toBeNull();
    expect(result.kind).toBe("entry_new");
  });

  it("公開中のアカウントへの申請は、公開中の名前・ハンドル・状態を持つ", () => {
    const [result] = attachPublishedEntry([submission], [published]);
    expect(result.existing).toMatchObject({
      account_name: "古い名前",
      bluesky_handle: "old.bsky.social",
      twitter_handle: "a",
      transition_status: "dual_active",
    });
  });

  it("同じ分野の申請は、その分野で公開中の分類を持ち、情報の更新になる", () => {
    const [result] = attachPublishedEntry([submission], [published]);
    expect(result.existing?.classification_name).toBe("プログラミング・OSS");
    expect(result.kind).toBe("entry_update");
  });

  it("別の分野の申請は、公開中の分類を持たず、別分野への追加になる", () => {
    const [result] = attachPublishedEntry([{ ...submission, field_id: "business" }], [published]);
    expect(result.existing?.classification_name).toBeNull();
    expect(result.kind).toBe("entry_add_field");
  });

  it("来て欲しいリストに紐付いた申請は、来て欲しいからの移行になる", () => {
    const [result] = attachPublishedEntry([{ ...submission, request_id: "r1" }], []);
    expect(result.kind).toBe("request_to_entry");
  });
});
