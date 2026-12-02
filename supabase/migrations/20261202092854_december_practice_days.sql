-- Extend reporting only on the five approved December dates; retain November data and permissions.
alter table public.cs_practice_reports drop constraint cs_practice_reports_duty_date_check;
alter table public.cs_practice_reports add constraint cs_practice_reports_duty_date_check check (
 (duty_date between date '2026-11-02' and date '2026-11-30' and duty_date <> date '2026-11-07')
 or duty_date in (date '2026-12-02',date '2026-12-03',date '2026-12-04',date '2026-12-07',date '2026-12-08')
);
alter table public.cs_practice_reports drop constraint cs_practice_reports_check2;
alter table public.cs_practice_reports add constraint cs_practice_reports_check2 check (
 case
 when duty_date=date '2026-12-07' then start_time is not distinct from time '08:00' and end_time=time '16:00'
 when duty_date in (date '2026-12-02',date '2026-12-03',date '2026-12-04',date '2026-12-08') then start_time is null and end_time=time '18:00'
 when extract(isodow from duty_date) in (6,7) then start_time is not distinct from time '08:00' and end_time=time '16:00'
 else start_time is null and end_time=case when duty_date<=date '2026-11-15' then time '19:00' else time '20:00' end
 end
);
-- December has no preset roster: teachers enter their own names in the report.
create or replace function public.cs_admin_manage_practice_report(p_operation text,p_id uuid,p_report jsonb default '{}'::jsonb,p_expected_updated_at timestamptz default null)
returns public.cs_practice_reports language plpgsql security invoker set search_path='' as $$
declare v public.cs_practice_reports; v_date date; v_names text[]; v_start time; v_end time;
begin
  if (select auth.uid()) is null or not (select private.cs_is_admin()) then raise exception 'Admin permission required' using errcode='42501'; end if;
  if p_operation is null or p_operation not in ('create','update','delete','restore') or p_id is null then raise exception 'Invalid operation' using errcode='22023'; end if;
  if p_operation<>'create' then
    select * into v from public.cs_practice_reports where id=p_id and status='published' for update;
    if not found then raise exception 'Report not found' using errcode='P0002'; end if;
    if p_expected_updated_at is null or v.updated_at is distinct from p_expected_updated_at then raise exception 'Report changed; reload before saving' using errcode='40001'; end if;
    if p_operation='update' and v.deleted_at is not null then raise exception 'Restore report before editing' using errcode='22023'; end if;
  end if;
  if p_operation in ('delete','restore') then
    update public.cs_practice_reports set deleted_at=case when p_operation='delete' then clock_timestamp() else null end where id=p_id returning * into v;
    return v;
  end if;
  if jsonb_typeof(p_report->'teacher_names') is distinct from 'array' then raise exception 'Teacher names required' using errcode='22023'; end if;
  select array_agg(trim(name) order by position) into v_names from jsonb_array_elements_text(p_report->'teacher_names') with ordinality as t(name,position);
  v_date=(p_report->>'duty_date')::date;
  v_start=case when v_date=date '2026-12-07' then time '08:00' when extract(isodow from v_date) in (6,7) then time '08:00' else null end;
  v_end=case when v_date=date '2026-12-07' then time '16:00' when v_date in (date '2026-12-02',date '2026-12-03',date '2026-12-04',date '2026-12-08') then time '18:00' when extract(isodow from v_date) in (6,7) then time '16:00' when v_date<=date '2026-11-15' then time '19:00' else time '20:00' end;
  if p_operation='create' then
    insert into public.cs_practice_reports(id,duty_date,team_id,teacher_name,teacher_names,outcome,details,action_taken,start_time,end_time,confirmed,photos,status)
    values(p_id,v_date,p_report->>'team_id',v_names[1],v_names,p_report->>'outcome',trim(p_report->>'details'),case when p_report->>'outcome'='incident' then trim(p_report->>'action_taken') else '' end,v_start,v_end,true,p_report->'photos','published') returning * into v;
  else
    update public.cs_practice_reports set duty_date=v_date,team_id=p_report->>'team_id',teacher_name=v_names[1],teacher_names=v_names,outcome=p_report->>'outcome',details=trim(p_report->>'details'),action_taken=case when p_report->>'outcome'='incident' then trim(p_report->>'action_taken') else '' end,start_time=v_start,end_time=v_end,photos=p_report->'photos' where id=p_id returning * into v;
  end if;
  return v;
end;
$$;
revoke all on function public.cs_admin_manage_practice_report(text,uuid,jsonb,timestamptz) from public,anon;
grant execute on function public.cs_admin_manage_practice_report(text,uuid,jsonb,timestamptz) to authenticated;
