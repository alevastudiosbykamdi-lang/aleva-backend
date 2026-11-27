CREATE TABLE studio_availability_dates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  availability_date DATE NOT NULL UNIQUE,
  is_open BOOLEAN NOT NULL DEFAULT true,
  notes TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_studio_availability_dates_open ON studio_availability_dates (availability_date) WHERE is_open = true;
CREATE TRIGGER studio_availability_dates_set_updated_at BEFORE UPDATE ON studio_availability_dates
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE studio_availability_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  availability_date_id UUID NOT NULL REFERENCES studio_availability_dates(id) ON DELETE CASCADE,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_open BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT studio_availability_slots_time_order CHECK (end_time > start_time),
  CONSTRAINT studio_availability_slots_unique_start UNIQUE (availability_date_id, start_time)
);
CREATE INDEX idx_studio_availability_slots_open ON studio_availability_slots (availability_date_id, start_time) WHERE is_open = true;
CREATE TRIGGER studio_availability_slots_set_updated_at BEFORE UPDATE ON studio_availability_slots
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
