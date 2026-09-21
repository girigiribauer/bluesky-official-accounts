import "server-only";

import { getSupabaseClient } from "src/lib/supabaseClient";

// 分野ごとの役割。管理者（moderators.is_admin）は分野に関係なく全権限のためここでは扱わない。
export type FieldRole = "contributor" | "maintainer";

// そのモデレーターの、その分野での役割を返す。参加していなければ null。
export async function getFieldRole(
  moderatorId: string,
  fieldId: string,
): Promise<FieldRole | null> {
  const { data } = await getSupabaseClient()
    .from("field_memberships")
    .select("role")
    .eq("moderator_id", moderatorId)
    .eq("field_id", fieldId)
    .maybeSingle();

  if (!data) return null;
  return data.role === "maintainer" ? "maintainer" : "contributor";
}
