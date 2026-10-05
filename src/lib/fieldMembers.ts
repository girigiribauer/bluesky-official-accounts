import type { FieldMembership } from "src/types/moderation";

export function selectableFieldIds(
  allFieldIds: string[],
  fieldMemberships: FieldMembership[],
  moderatorId: string,
  isAdmin: boolean
): string[] {
  if (isAdmin) return allFieldIds;
  const joined = new Set(
    fieldMemberships.filter((m) => m.moderator_id === moderatorId).map((m) => m.field_id)
  );
  return allFieldIds.filter((id) => joined.has(id));
}

type TeamMember = { id: string; name: string };

export function teamMembers(
  fieldMemberships: FieldMembership[],
  fieldId: string | undefined
): { maintainers: TeamMember[]; contributors: TeamMember[] } {
  const members = fieldId ? fieldMemberships.filter((m) => m.field_id === fieldId) : fieldMemberships;
  const toMember = (m: FieldMembership): TeamMember => ({
    id: `${m.moderator_id}-${m.field_id}`,
    name: m.moderators?.display_name ?? "",
  });
  return {
    maintainers: members.filter((m) => m.role === "maintainer").map(toMember),
    contributors: members.filter((m) => m.role !== "maintainer").map(toMember),
  };
}

export function moderatorRoleLabel(
  fieldMemberships: FieldMembership[],
  moderatorId: string,
  isAdmin: boolean,
  fieldId: string | undefined
): string {
  if (isAdmin) return "管理者";
  const isMaintainer = fieldMemberships.some(
    (m) => m.moderator_id === moderatorId && m.role === "maintainer" && (!fieldId || m.field_id === fieldId)
  );
  return isMaintainer ? "メンテナー" : "コントリビューター";
}
