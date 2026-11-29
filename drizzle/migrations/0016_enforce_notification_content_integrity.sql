REVOKE INSERT,UPDATE,DELETE ON public.app_notifications FROM authenticated,anon;
GRANT UPDATE(read_at) ON public.app_notifications TO authenticated;
CREATE FUNCTION public.guard_app_notification_update() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN IF to_jsonb(NEW)-'read_at' IS DISTINCT FROM to_jsonb(OLD)-'read_at' THEN RAISE EXCEPTION 'Only notification read status can be changed' USING ERRCODE='42501'; END IF;RETURN NEW;END $$;
REVOKE EXECUTE ON FUNCTION public.guard_app_notification_update() FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.guard_app_notification_update() TO service_role;
CREATE TRIGGER notification_read_status_only BEFORE UPDATE ON public.app_notifications FOR EACH ROW EXECUTE FUNCTION public.guard_app_notification_update();