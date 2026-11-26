ALTER TABLE refresh_tokens
  ADD COLUMN token_family_id uuid NOT NULL DEFAULT gen_random_uuid();

CREATE INDEX refresh_tokens_family_idx ON refresh_tokens (token_family_id);

CREATE TABLE login_attempt_aggregates (
  attempt_day date NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,
  ip_hash text NOT NULL,
  email_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 1 CHECK (attempts BETWEEN 1 AND 100),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (attempt_day, ip_hash, email_hash)
);

ALTER TABLE login_attempt_aggregates ENABLE ROW LEVEL SECURITY;
CREATE POLICY login_attempt_aggregates_system_only ON login_attempt_aggregates
  FOR ALL USING (app.is_internal_actor())
  WITH CHECK (app.is_internal_actor());
