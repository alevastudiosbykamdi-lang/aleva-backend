import type { NextFunction, Request, Response } from 'express';
import { HttpStatus } from '../types/api.types.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';
import {
  availabilityQuerySchema, createAvailabilityBulkSchema, createAvailabilityDateSchema,
  createAvailabilitySlotSchema, updateAvailabilityDateSchema, updateAvailabilitySlotSchema,
} from '../validators/studio-availability.validator.js';
import {
  createManagedAvailabilityBulk, createManagedAvailabilityDate, createManagedAvailabilitySlot,
  getManagedAvailability, getPublicAvailability, updateManagedAvailabilityDate,
  updateManagedAvailabilitySlot,
} from '../services/studio-availability.service.js';

function parse<T>(result: { success: boolean; data?: T; error?: { issues: Array<{ message: string }> } }): T {
  if (!result.success) throw AppError.badRequest(result.error?.issues[0]?.message ?? 'Invalid request');
  return result.data as T;
}
export async function listPublicStudioAvailability(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { sendSuccess(res, 'Studio availability retrieved', await getPublicAvailability(parse(availabilityQuerySchema.safeParse(req.query)))); } catch (error) { next(error); }
}
export async function listAdminStudioAvailability(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { sendSuccess(res, 'Studio availability retrieved', await getManagedAvailability(parse(availabilityQuerySchema.safeParse(req.query)))); } catch (error) { next(error); }
}
export async function createAdminAvailabilityDate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { sendSuccess(res, 'Availability date created', await createManagedAvailabilityDate(parse(createAvailabilityDateSchema.safeParse(req.body))), HttpStatus.CREATED); } catch (error) { next(error); }
}
export async function createAdminAvailabilityBulk(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { sendSuccess(res, 'Availability created', await createManagedAvailabilityBulk(parse(createAvailabilityBulkSchema.safeParse(req.body))), HttpStatus.CREATED); } catch (error) { next(error); }
}
export async function updateAdminAvailabilityDate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { sendSuccess(res, 'Availability date updated', await updateManagedAvailabilityDate(req.params['id'] as string, parse(updateAvailabilityDateSchema.safeParse(req.body)))); } catch (error) { next(error); }
}
export async function createAdminAvailabilitySlot(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { sendSuccess(res, 'Availability slot added', await createManagedAvailabilitySlot(req.params['id'] as string, parse(createAvailabilitySlotSchema.safeParse(req.body))), HttpStatus.CREATED); } catch (error) { next(error); }
}
export async function updateAdminAvailabilitySlot(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { sendSuccess(res, 'Availability slot updated', await updateManagedAvailabilitySlot(req.params['id'] as string, parse(updateAvailabilitySlotSchema.safeParse(req.body)))); } catch (error) { next(error); }
}
