CREATE TABLE studio_booking_galleries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES studio_bookings(id),
  title VARCHAR(255) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'available', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_studio_booking_galleries_status ON studio_booking_galleries (status, updated_at DESC);
CREATE TRIGGER studio_booking_galleries_set_updated_at BEFORE UPDATE ON studio_booking_galleries
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE FUNCTION ensure_studio_gallery_booking_submitted()
RETURNS TRIGGER AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM studio_bookings WHERE id = NEW.booking_id AND submitted_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'A studio gallery must belong to a submitted booking'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER studio_booking_galleries_require_submitted_booking
BEFORE INSERT OR UPDATE OF booking_id ON studio_booking_galleries
FOR EACH ROW EXECUTE FUNCTION ensure_studio_gallery_booking_submitted();

CREATE TABLE studio_gallery_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gallery_id UUID NOT NULL REFERENCES studio_booking_galleries(id),
  image_url TEXT NOT NULL,
  image_public_id VARCHAR(255) NOT NULL,
  caption VARCHAR(500) NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT studio_gallery_photos_id_gallery_unique UNIQUE (id, gallery_id)
);
CREATE INDEX idx_studio_gallery_photos_gallery ON studio_gallery_photos (gallery_id, sort_order, created_at);
CREATE TRIGGER studio_gallery_photos_set_updated_at BEFORE UPDATE ON studio_gallery_photos
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE studio_gallery_edits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gallery_id UUID NOT NULL REFERENCES studio_booking_galleries(id),
  original_photo_id UUID NULL,
  image_url TEXT NOT NULL,
  image_public_id VARCHAR(255) NOT NULL,
  caption VARCHAR(500) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT studio_gallery_edits_original_same_gallery_fkey
    FOREIGN KEY (original_photo_id, gallery_id)
    REFERENCES studio_gallery_photos(id, gallery_id) ON DELETE CASCADE
);
CREATE INDEX idx_studio_gallery_edits_gallery ON studio_gallery_edits (gallery_id, created_at);
CREATE TRIGGER studio_gallery_edits_set_updated_at BEFORE UPDATE ON studio_gallery_edits
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
