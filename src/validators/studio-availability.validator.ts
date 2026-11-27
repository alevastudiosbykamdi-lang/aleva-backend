import { z } from 'zod';

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD').refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, 'Date is invalid');
const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must use 24-hour HH:mm format');
const slotSchema = z.object({ startTime: timeSchema, endTime: timeSchema, isOpen: z.boolean().optional() })
  .refine((slot) => slot.endTime > slot.startTime, 'Slot endTime must be later than startTime');
function slotsDoNotOverlap(slots: Array<{ startTime: string; endTime: string }>): boolean {
  const ordered = [...slots].sort((a, b) => a.startTime.localeCompare(b.startTime));
  return ordered.every((slot, index) => index === 0 || slot.startTime >= (ordered[index - 1]?.endTime ?? ''));
}
const slotsSchema = z.array(slotSchema).min(1).max(48).refine(slotsDoNotOverlap, 'Time slots cannot overlap');

export const createAvailabilityDateSchema = z.object({
  date: dateSchema,
  isOpen: z.boolean().optional(),
  notes: z.string().trim().nullable().optional(),
  slots: slotsSchema,
});
export const updateAvailabilityDateSchema = z.object({
  date: dateSchema.optional(),
  isOpen: z.boolean().optional(),
  notes: z.string().trim().nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, 'At least one field is required');
export const createAvailabilitySlotSchema = slotSchema;
export const updateAvailabilitySlotSchema = z.object({
  startTime: timeSchema.optional(),
  endTime: timeSchema.optional(),
  isOpen: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, 'At least one field is required');

const bulkSelectionSchema = z.union([
  z.object({ dates: z.array(dateSchema).min(1).max(366) }),
  z.object({
    startDate: dateSchema,
    endDate: dateSchema,
    weekdays: z.array(z.number().int().min(0).max(6)).min(1).max(7).optional(),
  }),
]);
export const createAvailabilityBulkSchema = z.object({
  ...bulkSelectionSchema.options[0].shape,
  slots: slotsSchema,
  notes: z.string().trim().nullable().optional(),
}).or(z.object({
  ...bulkSelectionSchema.options[1].shape,
  slots: slotsSchema,
  notes: z.string().trim().nullable().optional(),
}));

export const availabilityQuerySchema = z.object({
  from: dateSchema.optional(),
  to: dateSchema.optional(),
  isOpen: z.enum(['true', 'false']).optional().transform((value) => value === undefined ? undefined : value === 'true'),
}).refine((query) => query.from === undefined || query.to === undefined || query.from <= query.to, 'from must be on or before to')
  .refine((query) => query.from === undefined || query.to === undefined ||
    Math.floor((Date.parse(`${query.to}T00:00:00.000Z`) - Date.parse(`${query.from}T00:00:00.000Z`)) / 86_400_000) < 366,
  'Availability queries cannot span more than 366 days');
