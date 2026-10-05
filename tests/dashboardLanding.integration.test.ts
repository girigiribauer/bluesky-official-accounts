import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "src/types/database";

config({ path: ".env.local" });

const MODERATOR_ID = "00000000-0000-0000-0000-000000000101";
const ADMIN_ID = "00000000-0000-0000-0000-000000000102";

const mockGetCurrentModerator = vi.fn();
vi.mock("src/lib/auth", () => ({
  getCurrentModerator: mockGetCurrentModerator,
}));

class RedirectError extends Error {
  constructor(public url: string) {
    super(url);
  }
}
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new RedirectError(url);
  },
}));

const { default: ModerationBetaPage } = await import("src/app/moderation_beta/(dashboard)/page");

function db() {
  return createClient<Database>(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
}

function moderatorRow(id: string, isAdmin: boolean) {
  return {
    id,
    did: `did:plc:landing-test-${id.slice(-3)}`,
    handle: `landing-test-${id.slice(-3)}`,
    display_name: "Landing Test",
    avatar: null,
    is_admin: isAdmin,
    created_at: "2026-01-01T00:00:00Z",
  };
}

async function open(field?: string): Promise<string | null> {
  try {
    await ModerationBetaPage({ searchParams: Promise.resolve(field ? { field } : {}) });
    return null;
  } catch (e) {
    if (e instanceof RedirectError) return e.url;
    throw e;
  }
}

beforeAll(async () => {
  const supabase = db();
  await supabase.from("moderators").insert([moderatorRow(MODERATOR_ID, false), moderatorRow(ADMIN_ID, true)]);
  await supabase.from("field_memberships").insert([
    { moderator_id: MODERATOR_ID, field_id: "tech", last_active_at: "2026-09-01T00:00:00Z" },
    { moderator_id: MODERATOR_ID, field_id: "sports", last_active_at: "2026-09-20T00:00:00Z" },
    { moderator_id: ADMIN_ID, field_id: "tech", last_active_at: "2026-09-20T00:00:00Z" },
  ]);
});

afterAll(async () => {
  const supabase = db();
  await supabase.from("field_memberships").delete().in("moderator_id", [MODERATOR_ID, ADMIN_ID]);
  await supabase.from("moderators").delete().in("id", [MODERATOR_ID, ADMIN_ID]);
});

beforeEach(() => {
  mockGetCurrentModerator.mockReset();
});

describe("分野を指定せずにダッシュボードを開く", () => {
  it("モデレーターは、最後に使った分野へ移る", async () => {
    mockGetCurrentModerator.mockResolvedValue(moderatorRow(MODERATOR_ID, false));
    expect(await open()).toBe("/moderation_beta?field=sports");
  });

  it("管理者は、参加している分野があっても移らず、すべての分野のまま表示される", async () => {
    mockGetCurrentModerator.mockResolvedValue(moderatorRow(ADMIN_ID, true));
    expect(await open()).toBeNull();
  });
});

describe("分野を指定してダッシュボードを開く", () => {
  it("モデレーターは、指定した分野のまま表示される", async () => {
    mockGetCurrentModerator.mockResolvedValue(moderatorRow(MODERATOR_ID, false));
    expect(await open("tech")).toBeNull();
  });

  it("管理者は、指定した分野のまま表示される", async () => {
    mockGetCurrentModerator.mockResolvedValue(moderatorRow(ADMIN_ID, true));
    expect(await open("tech")).toBeNull();
  });
});
