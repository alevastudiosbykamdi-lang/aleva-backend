CREATE TABLE studio_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  description TEXT NULL,
  tagline VARCHAR(500) NULL,
  starting_price NUMERIC(12, 2) NULL CHECK (starting_price IS NULL OR starting_price >= 0),
  duration_minutes INTEGER NULL CHECK (duration_minutes IS NULL OR duration_minutes > 0),
  estimated_photo_count INTEGER NULL CHECK (estimated_photo_count IS NULL OR estimated_photo_count >= 0),
  cover_image_url TEXT NULL,
  cover_image_public_id VARCHAR(255) NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_studio_services_public ON studio_services (sort_order, name) WHERE is_active = true;
CREATE TRIGGER studio_services_set_updated_at BEFORE UPDATE ON studio_services
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE studio_moods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL UNIQUE,
  slug VARCHAR(255) NOT NULL UNIQUE,
  description TEXT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER studio_moods_set_updated_at BEFORE UPDATE ON studio_moods
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE studio_inspirations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  image_url TEXT NOT NULL,
  image_public_id VARCHAR(255) NOT NULL,
  kind VARCHAR(30) NOT NULL DEFAULT 'photo_inspiration'
    CHECK (kind IN ('photo_inspiration', 'makeup_look')),
  price NUMERIC(12, 2) NULL CHECK (price IS NULL OR price >= 0),
  CHECK (kind = 'makeup_look' OR price IS NULL),
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_studio_inspirations_active ON studio_inspirations (sort_order, created_at DESC) WHERE is_active = true;
CREATE TRIGGER studio_inspirations_set_updated_at BEFORE UPDATE ON studio_inspirations
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE studio_service_inspirations (
  service_id UUID NOT NULL REFERENCES studio_services(id) ON DELETE CASCADE,
  inspiration_id UUID NOT NULL REFERENCES studio_inspirations(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (service_id, inspiration_id)
);
CREATE INDEX idx_studio_service_inspirations_inspiration ON studio_service_inspirations (inspiration_id);

CREATE TABLE studio_inspiration_moods (
  inspiration_id UUID NOT NULL REFERENCES studio_inspirations(id) ON DELETE CASCADE,
  mood_id UUID NOT NULL REFERENCES studio_moods(id) ON DELETE CASCADE,
  PRIMARY KEY (inspiration_id, mood_id)
);
CREATE INDEX idx_studio_inspiration_moods_mood ON studio_inspiration_moods (mood_id);
