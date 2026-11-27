ALTER TABLE studio_booking_galleries
  ADD COLUMN selection_submitted_at TIMESTAMPTZ NULL;

CREATE TABLE studio_gallery_photo_selections (
  gallery_id UUID NOT NULL REFERENCES studio_booking_galleries(id) ON DELETE CASCADE,
  original_photo_id UUID NOT NULL,
  selected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (gallery_id, original_photo_id),
  CONSTRAINT studio_gallery_photo_selections_photo_gallery_fkey
    FOREIGN KEY (original_photo_id, gallery_id)
    REFERENCES studio_gallery_photos(id, gallery_id) ON DELETE CASCADE
);
CREATE INDEX idx_studio_gallery_photo_selections_gallery
  ON studio_gallery_photo_selections (gallery_id, selected_at);

CREATE FUNCTION ensure_studio_gallery_selection_open()
RETURNS TRIGGER AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM studio_booking_galleries
    WHERE id = NEW.gallery_id AND status = 'available' AND selection_submitted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Selections can only be changed for an available, unsubmitted gallery'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER studio_gallery_selections_require_open_gallery
BEFORE INSERT OR UPDATE ON studio_gallery_photo_selections
FOR EACH ROW EXECUTE FUNCTION ensure_studio_gallery_selection_open();

CREATE FUNCTION prevent_deleting_submitted_selection_photo()
RETURNS TRIGGER AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM studio_gallery_photo_selections s
    JOIN studio_booking_galleries g ON g.id = s.gallery_id
    WHERE s.gallery_id = OLD.gallery_id AND s.original_photo_id = OLD.id
      AND g.selection_submitted_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'An original photo selected by a customer cannot be removed'
      USING ERRCODE = '23514';
  END IF;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER studio_gallery_photos_preserve_submitted_selections
BEFORE DELETE ON studio_gallery_photos
FOR EACH ROW EXECUTE FUNCTION prevent_deleting_submitted_selection_photo();
