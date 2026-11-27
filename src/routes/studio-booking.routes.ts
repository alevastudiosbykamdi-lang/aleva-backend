import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  createBookingDraft, getBooking, getBookingDraft, listBookingDrafts, listMyBookings,
  submitBookingDraft, updateBookingDraft,
} from '../controllers/studio-booking.controller.js';
const router = Router();
router.use(requireAuth);
router.use(requireRole('customer'));
router.get('/drafts', listBookingDrafts);
router.get('/', listMyBookings);
router.post('/drafts', createBookingDraft);
router.get('/drafts/:id', getBookingDraft);
router.patch('/drafts/:id', updateBookingDraft);
router.post('/drafts/:id/submit', submitBookingDraft);
router.get('/:id', getBooking);
export default router;
