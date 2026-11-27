CREATE TABLE studio_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES profiles(id),
  status VARCHAR(30) NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'pending_review')),
  service_id UUID NULL REFERENCES studio_services(id),
  availability_date_id UUID NULL REFERENCES studio_availability_dates(id),
  availability_slot_id UUID NULL REFERENCES studio_availability_slots(id),
  booking_date DATE NULL,
  booked_start_time TIME NULL,
  booked_end_time TIME NULL,
  preferred_location TEXT NULL,
  number_of_people INTEGER NULL CHECK (number_of_people IS NULL OR number_of_people > 0),
  special_requests TEXT NULL,
  additional_notes TEXT NULL,
  submitted_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT studio_bookings_status_submission_check CHECK (
    (status = 'draft' AND submitted_at IS NULL) OR
    (status = 'pending_review' AND submitted_at IS NOT NULL
      AND service_id IS NOT NULL AND availability_date_id IS NOT NULL AND availability_slot_id IS NOT NULL
      AND booking_date IS NOT NULL AND booked_start_time IS NOT NULL AND booked_end_time IS NOT NULL)
  )
);
CREATE INDEX idx_studio_bookings_customer_drafts
  ON studio_bookings (customer_id, updated_at DESC) WHERE status = 'draft';
CREATE INDEX idx_studio_bookings_date_submitted
  ON studio_bookings (booking_date, submitted_at) WHERE submitted_at IS NOT NULL;
CREATE UNIQUE INDEX idx_studio_bookings_slot_claim
  ON studio_bookings (availability_slot_id) WHERE submitted_at IS NOT NULL;
CREATE TRIGGER studio_bookings_set_updated_at BEFORE UPDATE ON studio_bookings
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE studio_booking_inspirations (
  booking_id UUID NOT NULL REFERENCES studio_bookings(id) ON DELETE CASCADE,
  inspiration_id UUID NOT NULL REFERENCES studio_inspirations(id),
  makeup_price_snapshot NUMERIC(12, 2) NULL CHECK (makeup_price_snapshot IS NULL OR makeup_price_snapshot >= 0),
  PRIMARY KEY (booking_id, inspiration_id)
);
