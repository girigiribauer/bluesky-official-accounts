import { describe, it, expect } from "vitest";
import { rejectReasonSchema, updateEntryStatusSchema } from "./moderation";

describe("updateEntryStatusSchema", () => {
  it.each(["unverified", "account_created", "dual_active", "migrated", "unknown"])(
    "%s を受け付ける",
    (status) => {
      expect(updateEntryStatusSchema.safeParse({ status }).success).toBe(true);
    }
  );

  it("not_migrated は拒否する（来てほしいアカウント側のステータス）", () => {
    expect(updateEntryStatusSchema.safeParse({ status: "not_migrated" }).success).toBe(false);
  });

  it("未知の値は拒否する", () => {
    expect(updateEntryStatusSchema.safeParse({ status: "invalid" }).success).toBe(false);
  });

  it("空文字は拒否する", () => {
    expect(updateEntryStatusSchema.safeParse({ status: "" }).success).toBe(false);
  });
});

describe("rejectReasonSchema", () => {
  it.each(["criteria", "incorrect", "duplicate"])("%s は補足が空でも受け付ける", (reason) => {
    expect(rejectReasonSchema.safeParse({ reason, note: "" }).success).toBe(true);
  });

  it("その他は補足があれば受け付ける", () => {
    expect(rejectReasonSchema.safeParse({ reason: "other", note: "理由" }).success).toBe(true);
  });

  it("その他で補足が空白だけなら拒否する", () => {
    expect(rejectReasonSchema.safeParse({ reason: "other", note: "  " }).success).toBe(false);
  });

  it("理由が選ばれていなければ拒否する", () => {
    expect(rejectReasonSchema.safeParse({ reason: "", note: "" }).success).toBe(false);
  });

  it("未知の理由は拒否する", () => {
    expect(rejectReasonSchema.safeParse({ reason: "spam", note: "" }).success).toBe(false);
  });
});
