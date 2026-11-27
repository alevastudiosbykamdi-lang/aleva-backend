import type { PoolClient } from 'pg';
import { pool } from '../database/pool.js';
import { getStudioDateAndTime } from '../utils/studioTime.js';
import type {
  AvailabilityDateFilter, AvailabilitySlotInput, CreateAvailabilityDateInput,
  StudioAvailabilityDate, StudioAvailabilitySlot, UpdateAvailabilityDateInput,
  UpdateAvailabilitySlotInput,
} from '../types/studio-availability.types.js';

function isoDate(value: unknown): string { return String(value).slice(0, 10); }
function isoTime(value: unknown): string { return String(value).slice(0, 5); }
function timestamp(value: unknown): string { return new Date(value as string | Date).toISOString(); }
function mapSlot(row: Record<string, unknown>): StudioAvailabilitySlot {
  return { id: row['id'] as string, startTime: isoTime(row['start_time']), endTime: isoTime(row['end_time']), isOpen: row['is_open'] as boolean, createdAt: timestamp(row['created_at']), updatedAt: timestamp(row['updated_at']) };
}
function mapDate(row: Record<string, unknown>, slots: StudioAvailabilitySlot[] = []): StudioAvailabilityDate {
  return { id: row['id'] as string, date: isoDate(row['availability_date']), isOpen: row['is_open'] as boolean, notes: (row['notes'] as string | null) ?? null, slots, createdAt: timestamp(row['created_at']), updatedAt: timestamp(row['updated_at']) };
}
async function slotsFor(client: PoolClient | typeof pool, dateId: string): Promise<StudioAvailabilitySlot[]> {
  const result = await client.query(`SELECT id, to_char(start_time, 'HH24:MI') AS start_time,
    to_char(end_time, 'HH24:MI') AS end_time, is_open, created_at, updated_at
    FROM studio_availability_slots WHERE availability_date_id = $1 ORDER BY start_time`, [dateId]);
  return (result.rows as Record<string, unknown>[]).map(mapSlot);
}
async function loadDate(client: PoolClient | typeof pool, id: string): Promise<StudioAvailabilityDate | null> {
  const result = await client.query('SELECT id, availability_date, is_open, notes, created_at, updated_at FROM studio_availability_dates WHERE id = $1', [id]);
  if (!result.rows[0]) return null;
  return mapDate(result.rows[0] as Record<string, unknown>, await slotsFor(client, id));
}
async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try { await client.query('BEGIN'); const result = await fn(client); await client.query('COMMIT'); return result; }
  catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}
async function insertSlots(client: PoolClient, dateId: string, slots: AvailabilitySlotInput[]): Promise<void> {
  for (const slot of slots) {
    const conflict = await client.query(`SELECT 1 FROM studio_availability_slots
      WHERE availability_date_id = $1 AND start_time < $3::time AND end_time > $2::time LIMIT 1`,
    [dateId, slot.startTime, slot.endTime]);
    if (conflict.rows.length) { const error = new Error('Availability time slots overlap') as Error & { code: string }; error.code = 'AVAILABILITY_OVERLAP'; throw error; }
    await client.query(`INSERT INTO studio_availability_slots (availability_date_id, start_time, end_time, is_open)
      VALUES ($1, $2::time, $3::time, $4)`, [dateId, slot.startTime, slot.endTime, slot.isOpen ?? true]);
  }
}
export async function listAvailability(filter: AvailabilityDateFilter, publicOnly = false): Promise<StudioAvailabilityDate[]> {
  const clauses: string[] = []; const values: unknown[] = [];
  if (filter.from) { values.push(filter.from); clauses.push(`availability_date >= $${values.length}::date`); }
  if (filter.to) { values.push(filter.to); clauses.push(`availability_date <= $${values.length}::date`); }
  if (filter.isOpen !== undefined) { values.push(filter.isOpen); clauses.push(`is_open = $${values.length}`); }
  const studioNow = publicOnly ? getStudioDateAndTime() : null;
  if (publicOnly && studioNow) {
    values.push(studioNow.date, studioNow.time);
    clauses.push(`is_open = true AND (availability_date > $${values.length - 1}::date OR
      (availability_date = $${values.length - 1}::date AND EXISTS (
        SELECT 1 FROM studio_availability_slots future_slot
        WHERE future_slot.availability_date_id = studio_availability_dates.id
          AND future_slot.is_open = true AND future_slot.start_time > $${values.length}::time)))`);
  }
  const dates = await pool.query(`SELECT id, availability_date, is_open, notes, created_at, updated_at FROM studio_availability_dates ${clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''} ORDER BY availability_date`, values);
  const rows = dates.rows as Record<string, unknown>[];
  const ids = rows.map((row) => row['id'] as string);
  if (!ids.length) return [];
  const slotClauses = ['availability_date_id = ANY($1::uuid[])'];
  const slotValues: unknown[] = [ids];
  if (publicOnly && studioNow) {
    slotValues.push(studioNow.date, studioNow.time);
    slotClauses.push('is_open = true AND EXISTS (SELECT 1 FROM studio_availability_dates d WHERE d.id = availability_date_id AND (d.availability_date > $2::date OR (d.availability_date = $2::date AND start_time > $3::time)))');
  }
  const slotResult = await pool.query(`SELECT id, availability_date_id, to_char(start_time, 'HH24:MI') AS start_time,
    to_char(end_time, 'HH24:MI') AS end_time, is_open, created_at, updated_at
    FROM studio_availability_slots WHERE ${slotClauses.join(' AND ')} ORDER BY start_time`, slotValues);
  const byDate = new Map<string, StudioAvailabilitySlot[]>();
  for (const slotRow of slotResult.rows as Record<string, unknown>[]) {
    const key = slotRow['availability_date_id'] as string;
    const group = byDate.get(key) ?? []; group.push(mapSlot(slotRow)); byDate.set(key, group);
  }
  return rows.map((row) => mapDate(row, byDate.get(row['id'] as string) ?? []))
    .filter((row) => !publicOnly || row.slots.length > 0);
}
export async function createAvailabilityDate(input: CreateAvailabilityDateInput): Promise<StudioAvailabilityDate> {
  return withTransaction(async (client) => {
    const result = await client.query(`INSERT INTO studio_availability_dates (availability_date, is_open, notes)
      VALUES ($1::date, $2, $3) RETURNING id`, [input.date, input.isOpen ?? true, input.notes ?? null]);
    const id = (result.rows[0] as { id: string }).id;
    await insertSlots(client, id, input.slots);
    const saved = await loadDate(client, id);
    if (!saved) throw new Error('Created availability date was not found');
    return saved;
  });
}
export async function createAvailabilityDatesBulk(dates: string[], slots: AvailabilitySlotInput[], notes?: string | null): Promise<{ createdDates: number; skippedDates: number; createdSlots: number }> {
  return withTransaction(async (client) => {
    let createdDates = 0; let skippedDates = 0; let createdSlots = 0;
    for (const date of dates) {
      const result = await client.query(`INSERT INTO studio_availability_dates (availability_date, is_open, notes)
        VALUES ($1::date, true, $2) ON CONFLICT (availability_date) DO NOTHING RETURNING id`, [date, notes ?? null]);
      if (!result.rows[0]) { skippedDates++; continue; }
      const id = (result.rows[0] as { id: string }).id;
      await insertSlots(client, id, slots);
      createdDates++; createdSlots += slots.length;
    }
    return { createdDates, skippedDates, createdSlots };
  });
}
export async function updateAvailabilityDate(id: string, input: UpdateAvailabilityDateInput): Promise<StudioAvailabilityDate | null> {
  const columns: Record<string, string> = { date: 'availability_date', isOpen: 'is_open', notes: 'notes' };
  const values: unknown[] = []; const updates: string[] = [];
  for (const [key, column] of Object.entries(columns)) { const value = input[key as keyof UpdateAvailabilityDateInput]; if (value !== undefined) { values.push(value); updates.push(`${column} = $${values.length}${key === 'date' ? '::date' : ''}`); } }
  if (!updates.length) return loadDate(pool, id);
  values.push(id);
  const result = await pool.query(`UPDATE studio_availability_dates SET ${updates.join(', ')} WHERE id = $${values.length} RETURNING id`, values);
  return result.rows[0] ? loadDate(pool, id) : null;
}
export async function createAvailabilitySlot(dateId: string, slot: AvailabilitySlotInput): Promise<StudioAvailabilityDate | null> {
  return withTransaction(async (client) => {
    const date = await client.query('SELECT id FROM studio_availability_dates WHERE id = $1 FOR UPDATE', [dateId]);
    if (!date.rows.length) return null;
    await insertSlots(client, dateId, [slot]);
    return loadDate(client, dateId);
  });
}
export async function updateAvailabilitySlot(id: string, input: UpdateAvailabilitySlotInput): Promise<StudioAvailabilitySlot | null> {
  return withTransaction(async (client) => {
    const initial = await client.query('SELECT availability_date_id FROM studio_availability_slots WHERE id = $1', [id]);
    if (!initial.rows[0]) return null;
    const dateId = (initial.rows[0] as { availability_date_id: string }).availability_date_id;
    await client.query('SELECT id FROM studio_availability_dates WHERE id = $1 FOR UPDATE', [dateId]);
    const current = await client.query('SELECT id, availability_date_id, start_time, end_time FROM studio_availability_slots WHERE id = $1 FOR UPDATE', [id]);
    if (!current.rows[0]) return null;
    const row = current.rows[0] as Record<string, unknown>;
    const startTime = input.startTime ?? isoTime(row['start_time']);
    const endTime = input.endTime ?? isoTime(row['end_time']);
    const conflict = await client.query(`SELECT 1 FROM studio_availability_slots
      WHERE availability_date_id = $1 AND id <> $2 AND start_time < $4::time AND end_time > $3::time LIMIT 1`,
    [dateId, id, startTime, endTime]);
    if (conflict.rows.length) { const error = new Error('Availability time slots overlap') as Error & { code: string }; error.code = 'AVAILABILITY_OVERLAP'; throw error; }
    const updates: string[] = []; const values: unknown[] = [];
    if (input.startTime !== undefined) { values.push(input.startTime); updates.push(`start_time = $${values.length}::time`); }
    if (input.endTime !== undefined) { values.push(input.endTime); updates.push(`end_time = $${values.length}::time`); }
    if (input.isOpen !== undefined) { values.push(input.isOpen); updates.push(`is_open = $${values.length}`); }
    values.push(id);
    const result = await client.query(`UPDATE studio_availability_slots SET ${updates.join(', ')} WHERE id = $${values.length}
      RETURNING id, to_char(start_time, 'HH24:MI') AS start_time, to_char(end_time, 'HH24:MI') AS end_time, is_open, created_at, updated_at`, values);
    return result.rows[0] ? mapSlot(result.rows[0] as Record<string, unknown>) : null;
  });
}
