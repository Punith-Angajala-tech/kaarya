CREATE OR REPLACE FUNCTION public.protect_worker_user_id()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.user_id IS DISTINCT FROM (CASE WHEN TG_OP = 'UPDATE' THEN OLD.user_id ELSE NULL END)
     AND current_user NOT IN ('service_role', 'postgres', 'supabase_admin') THEN
    RAISE EXCEPTION 'user_id can only be set by the server';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER workers_protect_user_id BEFORE INSERT OR UPDATE ON public.workers
FOR EACH ROW EXECUTE FUNCTION public.protect_worker_user_id();