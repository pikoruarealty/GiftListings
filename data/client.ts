// MOCK-DATA: browser-side swap point. Return the real OTP and lead services here.
import { createLocalStorageDeviceStore } from './device/local-storage-device-store';
import { mockLeadService } from './mock/lead-service';
import { mockOtpService } from './mock/otp-service';
import type { DeviceStore } from './repositories/device-store';
import type { LeadService } from './repositories/lead-service';
import type { OtpService } from './repositories/otp-service';

/**
 * BROWSER-SAFE data access: OTP, lead capture and the on-device store.
 * These never import seed data, so no project data reaches the client bundle.
 *
 * To plug in the real backend: return fetch-based implementations of OtpService and
 * LeadService here (calls to your API). Components stay untouched.
 */
export function getOtpService(): OtpService {
  return mockOtpService;
}

export function getLeadService(): LeadService {
  return mockLeadService;
}

let deviceStore: DeviceStore | null = null;
export function getDeviceStore(): DeviceStore {
  deviceStore ??= createLocalStorageDeviceStore();
  return deviceStore;
}

export type * from './types';
