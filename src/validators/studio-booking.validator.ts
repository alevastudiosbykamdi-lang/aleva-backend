import { z } from 'zod';

export const updateStudioBookingDraftSchema = z.object({
  serviceId: z.string().uuid().nullable().optional(),
  availabilityDateId: z.string().uuid().nullable().optional(),
  availabilitySlotId: z.string().uuid().nullable().optional(),
  inspirationIds: z.array(z.string().uuid()).max(100).optional(),
  preferredLocation: z.string().trim().max(2000).nullable().optional(),
  numberOfPeople: z.number().int().positive().nullable().optional(),
  specialRequests: z.string().trim().max(10_000).nullable().optional(),
  additionalNotes: z.string().trim().max(10_000).nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, 'At least one booking field is required');
