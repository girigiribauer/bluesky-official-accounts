import { describe, it, expect } from "vitest";
import { selectableFieldIds, teamMembers, moderatorRoleLabel } from "./fieldMembers";
import type { FieldMembership } from "src/types/moderation";

describe("selectableFieldIds", () => {
  const allFieldIds = ["public_infrastructure", "business", "tech", "sports"];
  const memberships: FieldMembership[] = [
    { moderator_id: "mod-1", field_id: "sports", role: "contributor", moderators: { is_admin: false, display_name: "", handle: "" } },
    { moderator_id: "mod-1", field_id: "tech", role: "maintainer", moderators: { is_admin: false, display_name: "", handle: "" } },
    { moderator_id: "mod-2", field_id: "business", role: "contributor", moderators: { is_admin: false, display_name: "", handle: "" } },
  ];

  it("参加している分野だけを、分野の並び順で返す", () => {
    expect(selectableFieldIds(allFieldIds, memberships, "mod-1", false)).toEqual(["tech", "sports"]);
  });

  it("管理者は参加に関係なくすべての分野を返す", () => {
    expect(selectableFieldIds(allFieldIds, memberships, "admin", true)).toEqual(allFieldIds);
  });

  it("どの分野にも参加していないとき、空を返す", () => {
    expect(selectableFieldIds(allFieldIds, memberships, "mod-3", false)).toEqual([]);
  });
});

describe("teamMembers", () => {
  const memberships: FieldMembership[] = [
    { moderator_id: "mod-1", field_id: "tech", role: "maintainer", moderators: { is_admin: false, display_name: "Aさん", handle: "" } },
    { moderator_id: "mod-2", field_id: "tech", role: "contributor", moderators: { is_admin: false, display_name: "Bさん", handle: "" } },
    { moderator_id: "mod-3", field_id: "sports", role: "contributor", moderators: { is_admin: false, display_name: "Cさん", handle: "" } },
  ];

  it("分野を選んでいるとき、その分野のメンバーをメンテナーとコントリビューターに分ける", () => {
    expect(teamMembers(memberships, "tech")).toEqual({
      maintainers: [{ id: "mod-1-tech", name: "Aさん" }],
      contributors: [{ id: "mod-2-tech", name: "Bさん" }],
    });
  });

  it("すべての分野のとき、全分野のメンバーを分ける", () => {
    const { maintainers, contributors } = teamMembers(memberships, undefined);
    expect(maintainers).toHaveLength(1);
    expect(contributors.map((m) => m.name)).toEqual(["Bさん", "Cさん"]);
  });
});

describe("moderatorRoleLabel", () => {
  const memberships: FieldMembership[] = [
    { moderator_id: "mod-1", field_id: "tech", role: "maintainer", moderators: { is_admin: false, display_name: "", handle: "" } },
    { moderator_id: "mod-1", field_id: "sports", role: "contributor", moderators: { is_admin: false, display_name: "", handle: "" } },
  ];

  it("管理者は分野に関係なく「管理者」", () => {
    expect(moderatorRoleLabel(memberships, "mod-1", true, "tech")).toBe("管理者");
  });

  it("選んでいる分野でメンテナーなら「メンテナー」", () => {
    expect(moderatorRoleLabel(memberships, "mod-1", false, "tech")).toBe("メンテナー");
  });

  it("選んでいる分野でメンテナーでなければ「コントリビューター」", () => {
    expect(moderatorRoleLabel(memberships, "mod-1", false, "sports")).toBe("コントリビューター");
  });
});
