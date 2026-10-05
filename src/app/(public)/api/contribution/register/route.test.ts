import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockMaybeSingle = vi.fn();
const mockPublishedMaybeSingle = vi.fn();
const mockInsert = vi.fn();

vi.mock("src/lib/supabaseClient", () => ({
  getSupabaseClient: vi.fn(() => ({
    from: vi.fn((table: string) => {
      if (table === "entries") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: mockPublishedMaybeSingle,
            })),
          })),
        };
      }
      if (table === "requests") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: mockMaybeSingle,
            })),
          })),
        };
      }
      // entry_submissions
      return { insert: mockInsert };
    }),
  })),
}));

vi.stubEnv("SUPABASE_URL", "https://dummy.supabase.co");
vi.stubEnv("SUPABASE_SECRET_KEY", "dummy");

const { POST } = await import("./route");

const validBody = {
  did: "did:plc:abc123",
  handle: "bsky.app",
  accountName: "Bluesky",
  fields: ["tech"],
  migrationStatus: "dual_active",
  twitterUrl: "https://x.com/bluesky",
  evidence: "カスタムドメインのため",
  website: "",
};

let ipCounter = 0;
const makeRequest = (body: unknown, ip?: string, origin?: string) =>
  new NextRequest("http://localhost/api/contribution/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip ?? `10.0.0.${++ipCounter}`,
      host: "localhost",
      ...(origin !== undefined && { origin }),
    },
    body: JSON.stringify(body),
  });

describe("POST /api/contribution/register", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockMaybeSingle.mockResolvedValue({ data: null });
    mockPublishedMaybeSingle.mockResolvedValue({ data: null });
    mockInsert.mockResolvedValue({ error: null });
  });

  it("正常な入力で200を返す", async () => {
    const res = await POST(makeRequest(validBody));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
  });

  it("ハニーポットが埋まっていたら400を返す", async () => {
    const res = await POST(makeRequest({ ...validBody, website: "filled" }));
    expect(res.status).toBe(400);
  });

  it("accountNameが空なら400を返す", async () => {
    const res = await POST(makeRequest({ ...validBody, accountName: "" }));
    expect(res.status).toBe(400);
  });

  it("fieldsが空なら400を返す", async () => {
    const res = await POST(makeRequest({ ...validBody, fields: [] }));
    expect(res.status).toBe(400);
  });

  it("fieldsが2つ以上なら400を返す", async () => {
    const res = await POST(makeRequest({ ...validBody, fields: ["a", "b"] }));
    expect(res.status).toBe(400);
  });


  it("twitterUrlが空なら400を返す", async () => {
    const res = await POST(makeRequest({ ...validBody, twitterUrl: "" }));
    expect(res.status).toBe(400);
  });

  it("不正なtwitterUrlフォーマットは400を返す", async () => {
    const res = await POST(makeRequest({
      ...validBody,
      twitterUrl: "https://bsky.app/profile/bluesky",
    }));
    expect(res.status).toBe(400);
  });

  it("存在しない分野IDは400を返す", async () => {
    const res = await POST(makeRequest({ ...validBody, fields: ["invalid_field"] }));
    expect(res.status).toBe(400);
  });

  it("twitterUrlがrequestsに存在する場合、request_idを設定してinsertする", async () => {
    mockMaybeSingle.mockResolvedValueOnce({ data: { id: "req-123" } });
    await POST(makeRequest(validBody));
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({ request_id: "req-123" })
    );
  });

  it("twitterUrlがrequestsに存在しない場合、request_idはnullでinsertする", async () => {
    mockMaybeSingle.mockResolvedValueOnce({ data: null });
    await POST(makeRequest(validBody));
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({ request_id: null })
    );
  });

  it("同じ分野に載っているアカウントの申請は、今の分類を入れてinsertする", async () => {
    mockPublishedMaybeSingle.mockResolvedValueOnce({
      data: { accounts: { account_fields: [{ field_id: "tech", classification_id: "class-1" }] } },
    });
    await POST(makeRequest(validBody));
    expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({ classification_id: "class-1" }));
  });

  it("別の分野にしか載っていないアカウントの申請は、分類を空にしてinsertする", async () => {
    mockPublishedMaybeSingle.mockResolvedValueOnce({
      data: { accounts: { account_fields: [{ field_id: "business", classification_id: "class-1" }] } },
    });
    await POST(makeRequest(validBody));
    expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({ classification_id: null }));
  });

  it("まだ公開されていないアカウントの申請は、分類を空にしてinsertする", async () => {
    await POST(makeRequest(validBody));
    expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({ classification_id: null }));
  });

  it("Supabase insert が失敗したら500を返す", async () => {
    mockInsert.mockResolvedValueOnce({ error: new Error("DB error") });
    const res = await POST(makeRequest(validBody));
    expect(res.status).toBe(500);
  });

  it("別オリジンからのリクエストは403を返す", async () => {
    const res = await POST(makeRequest(validBody, undefined, "https://evil.example.com"));
    expect(res.status).toBe(403);
  });

  it("同一オリジンからのリクエストは通過する", async () => {
    const res = await POST(makeRequest(validBody, undefined, "http://localhost"));
    expect(res.status).toBe(200);
  });
});
