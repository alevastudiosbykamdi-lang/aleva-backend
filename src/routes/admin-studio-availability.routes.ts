import { Router } from 'express';
import {
  createAdminAvailabilityBulk, createAdminAvailabilityDate, createAdminAvailabilitySlot,
  listAdminStudioAvailability, updateAdminAvailabilityDate, updateAdminAvailabilitySlot,
} from '../controllers/studio-availability.controller.js';
const router = Router();
router.get('/availability', listAdminStudioAvailability);
router.post('/availability/dates', createAdminAvailabilityDate);
router.post('/availability/bulk', createAdminAvailabilityBulk);
router.patch('/availability/dates/:id', updateAdminAvailabilityDate);
router.post('/availability/dates/:id/slots', createAdminAvailabilitySlot);
router.patch('/availability/slots/:id', updateAdminAvailabilitySlot);
export default router;
