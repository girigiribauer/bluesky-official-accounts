import { describe, it, expect } from "vitest";
import { entryRows, requestRows, groupRows, type ReviewRow } from "./reviewList";
import type { ReviewSubmission, RequestSubmission } from "src/types/moderation";

const entry: ReviewSubmission = {
  id: "e1",
  account_name: "日本経済新聞",
  bluesky_did: "did:plc:e1",
  bluesky_handle: "nikkei.com",
  twitter_url: "https://x.com/nikkei",
  field_id: "public_infrastructure",
  transition_status: "dual_active",
  evidence: null,
  classification_id: "c1",
  request_id: null,
  created_at: "2026-09-20T00:00:00Z",
  classifications: { id: "c1", name: "報道機関" },
  existing: null,
  kind: "entry_new",
};

const request: RequestSubmission = {
  id: "r1",
  display_name: "沖縄タイムス",
  twitter_handle: "theokinawatimes",
  field_id: "public_infrastructure",
  created_at: "2026-09-20T00:00:00Z",
};

const row = (fieldId: string, category: string, id: string): ReviewRow => ({
  id,
  href: "",
  fieldId,
  category,
  mark: "新規",
  name: id,
  twitterHandle: null,
});

describe("entryRows", () => {
  it("登録申請の行は、申請の種類に応じた印・分類・X と Bluesky のハンドルを持つ", () => {
    const [r] = entryRows([{ ...entry, kind: "entry_update" }], (id) => `/review/${id}`);
    expect(r).toEqual({
      id: "e1",
      href: "/review/e1",
      fieldId: "public_infrastructure",
      category: "報道機関",
      mark: "更新",
      name: "日本経済新聞",
      twitterHandle: "nikkei",
      blueskyHandle: "nikkei.com",
    });
  });

  it("分類の無い登録申請は「未分類」に入る", () => {
    const [r] = entryRows([{ ...entry, classifications: null }], (id) => id);
    expect(r.category).toBe("未分類");
  });

  it("X の URL が無い登録申請は、X のハンドルを持たない", () => {
    const [r] = entryRows([{ ...entry, twitter_url: null }], (id) => id);
    expect(r.twitterHandle).toBeNull();
  });
});

describe("requestRows", () => {
  it("来て欲しい申請の行は「来て欲しい」の印で「未分類」に入り、Bluesky の列を持たない", () => {
    const [r] = requestRows([request], (id) => `/review/request/${id}`);
    expect(r).toEqual({
      id: "r1",
      href: "/review/request/r1",
      fieldId: "public_infrastructure",
      category: "未分類",
      mark: "来て欲しい",
      name: "沖縄タイムス",
      twitterHandle: "theokinawatimes",
    });
  });
});

describe("groupRows", () => {
  it("分野は分野マスターの並び順に並ぶ", () => {
    const groups = groupRows([row("tech", "A", "1"), row("public_infrastructure", "A", "2")]);
    expect(groups.map((g) => g.fieldId)).toEqual(["public_infrastructure", "tech"]);
  });

  it("分野マスターに無い分野は最後に並ぶ", () => {
    const groups = groupRows([row("unknown_field", "A", "1"), row("tech", "A", "2")]);
    expect(groups.map((g) => g.fieldId)).toEqual(["tech", "unknown_field"]);
  });

  it("分野の中では、分類は申請が来た順に並び、「未分類」は最後に来る", () => {
    const [field] = groupRows([
      row("tech", "未分類", "1"),
      row("tech", "B", "2"),
      row("tech", "A", "3"),
      row("tech", "B", "4"),
    ]);
    expect(field.groups.map((g) => g.label)).toEqual(["B", "A", "未分類"]);
    expect(field.groups[0].rows.map((r) => r.id)).toEqual(["2", "4"]);
  });
});
