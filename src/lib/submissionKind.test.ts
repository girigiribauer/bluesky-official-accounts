import { describe, it, expect } from "vitest";
import { entryKind, submissionMark, reviewTitle } from "./submissionKind";

describe("entryKind", () => {
  it("来て欲しいリストに紐付いた申請は、公開済みでも「来て欲しいからの移行」", () => {
    expect(entryKind({ fromRequest: true, published: true, publishedInField: true })).toBe("request_to_entry");
  });

  it("公開済みのアカウントへの同じ分野の申請は「情報の更新」", () => {
    expect(entryKind({ fromRequest: false, published: true, publishedInField: true })).toBe("entry_update");
  });

  it("公開済みのアカウントへの別の分野の申請は「別分野への追加」", () => {
    expect(entryKind({ fromRequest: false, published: true, publishedInField: false })).toBe("entry_add_field");
  });

  it("公開されていないアカウントの申請は「新規登録」", () => {
    expect(entryKind({ fromRequest: false, published: false, publishedInField: false })).toBe("entry_new");
  });
});

describe("submissionMark", () => {
  it.each([
    ["entry_new", "新規"],
    ["request_to_entry", "新規"],
    ["entry_update", "更新"],
    ["entry_add_field", "更新"],
    ["request_new", "来て欲しい"],
  ] as const)("%s の申請には一覧で「%s」の印を付ける", (kind, mark) => {
    expect(submissionMark(kind)).toBe(mark);
  });
});

describe("reviewTitle", () => {
  it.each([
    ["entry_new", "登録アカウントの新規レビュー"],
    ["entry_update", "登録アカウントの更新レビュー"],
    ["entry_add_field", "登録アカウントの別分野への追加レビュー"],
    ["request_to_entry", "来て欲しいアカウントの移行レビュー"],
    ["request_new", "来て欲しいアカウントの新規レビュー"],
  ] as const)("%s の申請の詳細は「%s」と見出しを付ける", (kind, title) => {
    expect(reviewTitle(kind)).toBe(title);
  });
});
