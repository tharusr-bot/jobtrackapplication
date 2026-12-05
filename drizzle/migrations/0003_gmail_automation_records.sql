CREATE TABLE public.app_user_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  connector_id text NOT NULL,
  connection_key_ciphertext text NOT NULL,
  email_address text NOT NULL DEFAULT '',
  reconnect_required boolean NOT NULL DEFAULT false,
  last_sync_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, connector_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_user_connections TO service_role;
ALTER TABLE public.app_user_connections ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.email_detections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  gmail_message_id text NOT NULL,
  gmail_thread_id text NOT NULL DEFAULT '',
  subject text NOT NULL DEFAULT '',
  sender text NOT NULL DEFAULT '',
  received_at timestamptz,
  company text NOT NULL DEFAULT '',
  job_title text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  job_url text NOT NULL DEFAULT '',
  detected_status text NOT NULL DEFAULT '',
  confidence numeric NOT NULL DEFAULT 0,
  application_id text,
  review_status text NOT NULL DEFAULT 'pending',
  extraction jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, gmail_message_id)
);
GRANT SELECT, UPDATE, DELETE ON public.email_detections TO authenticated;
GRANT ALL ON public.email_detections TO service_role;
ALTER TABLE public.email_detections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own email detections" ON public.email_detections FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users can update own email detections" ON public.email_detections FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can delete own email detections" ON public.email_detections FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

CREATE TABLE public.automation_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  application_id text,
  kind text NOT NULL,
  message text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.automation_activities TO authenticated;
GRANT ALL ON public.automation_activities TO service_role;
ALTER TABLE public.automation_activities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own automation activity" ON public.automation_activities FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

CREATE INDEX email_detections_user_review_idx ON public.email_detections (user_id, review_status, created_at DESC);
CREATE INDEX automation_activities_user_created_idx ON public.automation_activities (user_id, created_at DESC);