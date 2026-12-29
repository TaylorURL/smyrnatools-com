begin;
drop function public.dispatch_operator_staffing(date, text[]);
drop function public.record_dispatch_loads(date, jsonb);
drop table public.dispatch_loads, public.dispatch_plant_days;
drop function public.has_it_access();
commit;
