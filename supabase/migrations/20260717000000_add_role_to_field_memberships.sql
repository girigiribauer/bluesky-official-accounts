-- ---------------------------------------------------------------------------
-- field_memberships に role を追加。
-- 役割は分野ごとに独立するため、moderators ではなく membership 単位で持つ。
--   - contributor: 申請のレビュー・承認・却下は直接。構造的操作（分類整理・エントリー編集）は提案どまり
--   - maintainer:  構造的操作を直接反映でき、コントリビューターの提案を承認する
-- 管理者（moderators.is_admin）は役割に関わらず全権限を持つため、ここでは扱わない。
-- 既存レコード・新規参加はすべて contributor から始める（昇格は別途）。
-- ---------------------------------------------------------------------------
alter table field_memberships
  add column role text not null default 'contributor'
    check (role in ('contributor', 'maintainer'));
