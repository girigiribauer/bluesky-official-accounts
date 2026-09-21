-- ---------------------------------------------------------------------------
-- proposals
-- 分類整理（分類の作成・リネーム・削除）の「承認待ちの変更要求（change-request）」。
--
-- maintainer / 管理者は classifications を直接操作するため、このテーブルには積まない。
-- 権限のない contributor の変更要求だけを保留として積み、
-- maintainer が承認したらそのCRUDを実行、却下したら破棄する。
-- ＝このキューには「承認が要る変更」だけが並ぶ（classifications 側は状態列を持たない）。
--
-- kind ごとの意味:
--   create: 新しい分類を作る（name を使う／classification_id は null）
--   rename: 分類の名前を変える（classification_id と name を使う）
--   delete: 分類を削除する（classification_id を使う／所属アカウントは未分類=null に戻す）
-- ---------------------------------------------------------------------------
create table proposals (
  id                uuid        primary key default gen_random_uuid(),
  field_id          text        not null references fields(id),
  proposer_id       uuid        not null references moderators(id),
  kind              text        not null check (kind in ('create', 'rename', 'delete')),
  classification_id uuid        references classifications(id), -- rename / delete の対象
  name              text,                                       -- create / rename の新しい名前
  status            text        not null default 'pending'
                      check (status in ('pending', 'approved', 'rejected')),
  resolved_by       uuid        references moderators(id),
  resolved_at       timestamptz,
  resolved_reason   text,
  created_at        timestamptz not null default now()
);

-- 分野ごとの保留提案を引くための部分索引
create index proposals_pending_field_idx
  on proposals (field_id)
  where status = 'pending';
