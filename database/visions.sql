CREATE TABLE app.visions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  title text NOT NULL,
  sender text NOT NULL,
  city text NOT NULL,
  thumbnail text NOT NULL,
  particles text NOT NULL,
  ambience text NOT NULL,
  has_voice boolean NOT NULL DEFAULT false,
  temp_c integer NOT NULL,
  wind_level integer NOT NULL,
  scent_tag text NOT NULL DEFAULT '',
  visibility text NOT NULL DEFAULT 'public',
  hearts integer NOT NULL DEFAULT 0,
  owner_token text,
  created_at timestamptz NOT NULL DEFAULT now(),
  packet jsonb NOT NULL,
  CONSTRAINT visions_visibility_check CHECK (visibility IN ('public', 'private')),
  CONSTRAINT visions_hearts_nonneg_check CHECK (hearts >= 0),
  CONSTRAINT visions_temp_range_check CHECK (temp_c BETWEEN -60 AND 60),
  CONSTRAINT visions_wind_range_check CHECK (wind_level BETWEEN 0 AND 3)
);
CREATE INDEX visions_public_created_at_idx ON app.visions (visibility, created_at);
CREATE INDEX visions_public_hearts_idx ON app.visions (visibility, hearts);
CREATE INDEX visions_public_hearts_created_idx ON app.visions (visibility, hearts DESC, created_at DESC);
CREATE INDEX visions_created_at_desc_idx ON app.visions (created_at DESC);
CREATE TABLE app.vision_echoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vision_id uuid NOT NULL,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT vision_echoes_vision_id_fkey FOREIGN KEY (vision_id) REFERENCES app.visions (id) ON DELETE CASCADE,
  CONSTRAINT vision_echoes_message_len_check CHECK (char_length(btrim(message)) BETWEEN 1 AND 120)
);
CREATE INDEX vision_echoes_vision_created_at_idx ON app.vision_echoes (vision_id, created_at);
CREATE INDEX vision_echoes_created_at_desc_idx ON app.vision_echoes (created_at DESC);
CREATE INDEX vision_echoes_vision_created_desc_idx ON app.vision_echoes (vision_id, created_at DESC);
