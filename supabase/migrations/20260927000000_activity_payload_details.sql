drop function if exists approve_entry_submission(uuid, uuid, text);

create or replace function approve_entry_submission(
  p_submission_id  uuid,
  p_moderator_id   uuid,
  p_kind           text,
  p_twitter_handle text default null
) returns void
language plpgsql
as $$
declare
  s             entry_submissions%rowtype;
  v_account_id  uuid;
  v_entry_id    uuid;
  v_entry_found boolean;
  v_field_found boolean := false;
  v_class_name  text;
  v_published   jsonb;
begin
  select * into s from entry_submissions where id = p_submission_id;
  if not found then
    raise exception 'entry_submission not found: %', p_submission_id;
  end if;

  select name into v_class_name from classifications where id = s.classification_id;

  select id, account_id into v_entry_id, v_account_id
  from entries where bluesky_did = s.bluesky_did;
  v_entry_found := found;

  if v_entry_found then
    perform 1 from account_fields
      where account_id = v_account_id and field_id = s.field_id;
    v_field_found := found;

    select jsonb_build_object(
      'account_name',        a.display_name,
      'bluesky_handle',      e.bluesky_handle,
      'twitter_handle',      e.twitter_handle,
      'transition_status',   e.transition_status,
      'classification_name', c.name
    )
    into v_published
    from entries e
    join accounts a on a.id = e.account_id
    left join account_fields af on af.account_id = e.account_id and af.field_id = s.field_id
    left join classifications c on c.id = af.classification_id
    where e.id = v_entry_id;

    update entries
      set bluesky_handle    = s.bluesky_handle,
          twitter_handle    = p_twitter_handle,
          transition_status = s.transition_status,
          updated_at        = now()
      where id = v_entry_id;

    update accounts set display_name = s.account_name where id = v_account_id;

    if v_field_found then
      update account_fields
        set classification_id = s.classification_id
        where account_id = v_account_id and field_id = s.field_id;
    else
      insert into account_fields (account_id, field_id, classification_id)
      values (v_account_id, s.field_id, s.classification_id);
    end if;
  else
    insert into accounts (display_name, submitted_by)
    values (s.account_name, null)
    returning id into v_account_id;

    insert into entries (account_id, bluesky_did, bluesky_handle, twitter_handle, transition_status, approved_at)
    values (v_account_id, s.bluesky_did, s.bluesky_handle, p_twitter_handle, s.transition_status, now());

    insert into account_fields (account_id, field_id, classification_id)
    values (v_account_id, s.field_id, s.classification_id);
  end if;

  if s.evidence is not null and btrim(s.evidence) <> '' then
    insert into evidences (account_id, moderator_id, content)
    values (v_account_id, p_moderator_id, btrim(s.evidence));
  end if;

  insert into activities (moderator_id, action, payload)
  values (
    p_moderator_id,
    'approve',
    jsonb_build_object(
      'account_id',   v_account_id,
      'display_name', s.account_name,
      'field_id',     s.field_id,
      'kind',         p_kind,
      'published',    v_published,
      'submission',   jsonb_build_object(
        'account_name',        s.account_name,
        'bluesky_did',         s.bluesky_did,
        'bluesky_handle',      s.bluesky_handle,
        'twitter_handle',      p_twitter_handle,
        'transition_status',   s.transition_status,
        'field_id',            s.field_id,
        'classification_name', v_class_name,
        'evidence',            s.evidence
      )
    )
  );

  delete from entry_submissions where id = p_submission_id;

  if s.request_id is not null then
    delete from requests where id = s.request_id;
  end if;
end;
$$;

create or replace function approve_request_submission(
  p_submission_id uuid,
  p_moderator_id  uuid
) returns void
language plpgsql
as $$
declare
  s            request_submissions%rowtype;
  v_account_id uuid;
begin
  select * into s from request_submissions where id = p_submission_id;
  if not found then
    raise exception 'request_submission not found: %', p_submission_id;
  end if;

  insert into accounts (display_name, submitted_by)
  values (s.display_name, null)
  returning id into v_account_id;

  insert into requests (account_id, twitter_handle, field_id)
  values (v_account_id, s.twitter_handle, s.field_id);

  insert into account_fields (account_id, field_id, classification_id)
  values (v_account_id, s.field_id, null);

  insert into activities (moderator_id, action, payload)
  values (
    p_moderator_id,
    'approve',
    jsonb_build_object(
      'account_id',   v_account_id,
      'display_name', s.display_name,
      'field_id',     s.field_id,
      'kind',         'request_new',
      'submission',   jsonb_build_object(
        'display_name',   s.display_name,
        'twitter_handle', s.twitter_handle,
        'field_id',       s.field_id
      )
    )
  );

  delete from request_submissions where id = p_submission_id;
end;
$$;
