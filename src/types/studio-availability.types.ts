export interface StudioAvailabilitySlot {
  id: string;
  startTime: string;
  endTime: string;
  isOpen: boolean;
  createdAt: string;
  updatedAt: string;
}
export interface StudioAvailabilityDate {
  id: string;
  date: string;
  isOpen: boolean;
  notes: string | null;
  slots: StudioAvailabilitySlot[];
  createdAt: string;
  updatedAt: string;
}
export interface AvailabilitySlotInput { startTime: string; endTime: string; isOpen?: boolean }
export interface CreateAvailabilityDateInput { date: string; isOpen?: boolean; notes?: string | null; slots: AvailabilitySlotInput[] }
export interface UpdateAvailabilityDateInput { date?: string; isOpen?: boolean; notes?: string | null }
export interface UpdateAvailabilitySlotInput { startTime?: string; endTime?: string; isOpen?: boolean }
export interface AvailabilityDateFilter { from?: string; to?: string; isOpen?: boolean }
