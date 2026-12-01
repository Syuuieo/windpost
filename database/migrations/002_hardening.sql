-- Idempotent hardening migration for Windpost production database.
-- Safe to run multiple times without dropping or clearing existing data.

DO $$
DECLARE
  fk_name text;
BEGIN
  SELECT tc.constraint_name
    INTO fk_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON tc.constraint_name = kcu.constraint_name
     AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage ccu
      ON tc.constraint_name = ccu.constraint_name
     AND tc.table_schema = ccu.table_schema
   WHERE tc.constraint_type = 'FOREIGN KEY'
     AND tc.table_schema = 'app'
     AND tc.table_name = 'vision_echoes'
     AND kcu.column_name = 'vision_id'
     AND ccu.table_schema = 'app'
     AND ccu.table_name = 'visions'
     AND ccu.column_name = 'id'
   LIMIT 1;

  IF fk_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE app.vision_echoes DROP CONSTRAINT %I', fk_name);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'vision_echoes_vision_id_fkey'
       AND conrelid = 'app.vision_echoes'::regclass
  ) THEN
    ALTER TABLE app.vision_echoes
      ADD CONSTRAINT vision_echoes_vision_id_fkey
      FOREIGN KEY (vision_id) REFERENCES app.visions (id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS visions_public_hearts_created_idx
  ON app.visions (visibility, hearts DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS visions_created_at_desc_idx
  ON app.visions (created_at DESC);

CREATE INDEX IF NOT EXISTS vision_echoes_created_at_desc_idx
  ON app.vision_echoes (created_at DESC);

CREATE INDEX IF NOT EXISTS vision_echoes_vision_created_desc_idx
  ON app.vision_echoes (vision_id, created_at DESC);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'visions_visibility_check'
       AND conrelid = 'app.visions'::regclass
  ) THEN
    ALTER TABLE app.visions
      ADD CONSTRAINT visions_visibility_check
      CHECK (visibility IN ('public', 'private'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'visions_hearts_nonneg_check'
       AND conrelid = 'app.visions'::regclass
  ) THEN
    ALTER TABLE app.visions
      ADD CONSTRAINT visions_hearts_nonneg_check
      CHECK (hearts >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'visions_temp_range_check'
       AND conrelid = 'app.visions'::regclass
  ) THEN
    ALTER TABLE app.visions
      ADD CONSTRAINT visions_temp_range_check
      CHECK (temp_c BETWEEN -60 AND 60);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'visions_wind_range_check'
       AND conrelid = 'app.visions'::regclass
  ) THEN
    ALTER TABLE app.visions
      ADD CONSTRAINT visions_wind_range_check
      CHECK (wind_level BETWEEN 0 AND 3);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'vision_echoes_message_len_check'
       AND conrelid = 'app.vision_echoes'::regclass
  ) THEN
    ALTER TABLE app.vision_echoes
      ADD CONSTRAINT vision_echoes_message_len_check
      CHECK (char_length(btrim(message)) BETWEEN 1 AND 120);
  END IF;
END $$;
