ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS morning_emails_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS last_morning_email_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_streak_email_at TIMESTAMPTZ;

select cron.unschedule(jobid) from cron.job where jobname in ('isabot-morning-pulse','isabot-streak-saver');

select cron.schedule('isabot-morning-pulse', '30 12 * * *', $$
  select net.http_post(
    url := 'https://project--8567fee6-efba-493a-9992-b46fab1eeaa1.lovable.app/api/public/hooks/daily-morning-pulse',
    headers := jsonb_build_object('Content-Type','application/json','x-cron-key',(select key from private.cron_keys where name = 'inactivity')),
    body := '{}'::jsonb);
$$);

select cron.schedule('isabot-streak-saver', '0 23 * * *', $$
  select net.http_post(
    url := 'https://project--8567fee6-efba-493a-9992-b46fab1eeaa1.lovable.app/api/public/hooks/streak-saver',
    headers := jsonb_build_object('Content-Type','application/json','x-cron-key',(select key from private.cron_keys where name = 'inactivity')),
    body := '{}'::jsonb);
$$);