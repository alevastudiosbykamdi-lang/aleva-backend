ALTER TABLE studio_bookings
  DROP CONSTRAINT studio_bookings_status_submission_check;

ALTER TABLE studio_bookings
  ADD CONSTRAINT studio_bookings_status_submission_check CHECK (
    (status = 'draft' AND submitted_at IS NULL) OR
    (status IN ('pending_review', 'in_progress', 'completed') AND submitted_at IS NOT NULL
      AND service_id IS NOT NULL AND availability_date_id IS NOT NULL AND availability_slot_id IS NOT NULL
      AND booking_date IS NOT NULL AND booked_start_time IS NOT NULL AND booked_end_time IS NOT NULL)
  );
