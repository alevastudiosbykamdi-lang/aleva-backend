import {
  createAvailabilityDate, createAvailabilityDatesBulk, createAvailabilitySlot,
  listAvailability, updateAvailabilityDate, updateAvailabilitySlot,
} from '../repositories/studio-availability.repository.js';
import { AppError } from '../utils/AppError.js';
import type {
  AvailabilityDateFilter, AvailabilitySlotInput, CreateAvailabilityDateInput,
  UpdateAvailabilityDateInput, UpdateAvailabilitySlotInput,
} from '../types/studio-availability.types.js';

type BulkInput = {
  dates?: string[]; startDate?: string; endDate?: string; weekdays?: number[];
  slots: AvailabilitySlotInput[]; notes?: string | null;
};
function repositoryError(error: unknown): never {
  const code = (error as { code?: string } | null)?.code;
  if (code === '23505') throw AppError.conflict('Availability already exists for this date or time');
  if (code === '23514') throw AppError.badRequest('Time slot end must be later than its start');
  if (code === 'AVAILABILITY_OVERLAP') throw AppError.conflict('Time slots on the same date cannot overlap');
  throw error;
}
function datesInRange(input: BulkInput): string[] {
  if (input.dates) return [...new Set(input.dates)].sort();
  if (!input.startDate || !input.endDate || input.endDate < input.startDate) {
    throw AppError.badRequest('endDate must be on or after startDate');
  }
  const first = Date.parse(`${input.startDate}T00:00:00.000Z`);
  const last = Date.parse(`${input.endDate}T00:00:00.000Z`);
  const dayCount = Math.floor((last - first) / 86_400_000) + 1;
  if (dayCount > 366) throw AppError.badRequest('A bulk date range cannot exceed 366 days');
  const allowedWeekdays = input.weekdays ? new Set(input.weekdays) : null;
  const dates: string[] = [];
  for (let offset = 0; offset < dayCount; offset++) {
    const date = new Date(first + offset * 86_400_000);
    if (!allowedWeekdays || allowedWeekdays.has(date.getUTCDay())) dates.push(date.toISOString().slice(0, 10));
  }
  if (!dates.length) throw AppError.badRequest('The selected weekdays do not occur in this date range');
  return dates;
}
export function getPublicAvailability(filter: AvailabilityDateFilter) {
  if (!filter.from || !filter.to) throw AppError.badRequest('from and to dates are required');
  return listAvailability(filter, true);
}
export const getManagedAvailability = (filter: AvailabilityDateFilter) => listAvailability(filter);
export async function createManagedAvailabilityDate(input: CreateAvailabilityDateInput) {
  try { return await createAvailabilityDate(input); } catch (error) { return repositoryError(error); }
}
export async function createManagedAvailabilityBulk(input: BulkInput) {
  try { return await createAvailabilityDatesBulk(datesInRange(input), input.slots, input.notes); }
  catch (error) { return repositoryError(error); }
}
export async function updateManagedAvailabilityDate(id: string, input: UpdateAvailabilityDateInput) {
  try {
    const result = await updateAvailabilityDate(id, input);
    if (!result) throw AppError.notFound('Availability date not found');
    return result;
  } catch (error) { return repositoryError(error); }
}
export async function createManagedAvailabilitySlot(dateId: string, input: AvailabilitySlotInput) {
  try {
    const result = await createAvailabilitySlot(dateId, input);
    if (!result) throw AppError.notFound('Availability date not found');
    return result;
  } catch (error) { return repositoryError(error); }
}
export async function updateManagedAvailabilitySlot(id: string, input: UpdateAvailabilitySlotInput) {
  try {
    const result = await updateAvailabilitySlot(id, input);
    if (!result) throw AppError.notFound('Availability slot not found');
    return result;
  } catch (error) { return repositoryError(error); }
}
