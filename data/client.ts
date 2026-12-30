// MOCK-DATA: browser-side swap point. Codes and leads are handled on the server; the visitor's
// own list of enquiries is still kept on the device.
import { visitorRef } from '@/lib/analytics/track';
import { createLocalStorageDeviceStore } from './device/local-storage-device-store';
import {
  cancelEnquiryAction,
  changeVisitAction,
  listEnquiriesAction,
  storeEnquiryAction,
  storeSiteVisitAction,
  visitSlotsAction,
} from './lead-actions';
import { createMockLeadService } from './mock/lead-service';
import { checkSessionAction, requestOtpAction, verifyOtpAction } from './otp-actions';
import { correctMyDataAction, fileRequestAction, myDataAction } from './privacy-actions';
import type { DeviceStore } from './repositories/device-store';
import type { LeadService } from './repositories/lead-service';
import type { OtpService } from './repositories/otp-service';

/**
 * BROWSER-SAFE data access: OTP, lead capture and the on-device store.
 * These never import seed data, so no project data reaches the client bundle.
 *
 * Both are server actions behind the typed interfaces: components stay untouched whatever serves
 * them.
 */
const otpService: OtpService = {
  requestOtp: requestOtpAction,
  verifyOtp: verifyOtpAction,
  checkSession: checkSessionAction,
};

export function getOtpService(): OtpService {
  return otpService;
}

const leadService = createMockLeadService(
  {
    // The browser's ids go with a request only where the browsing record was accepted.
    enquiry: (input) => storeEnquiryAction(input, visitorRef()),
    siteVisit: (input) => storeSiteVisitAction(input, visitorRef()),
    list: listEnquiriesAction,
    change: changeVisitAction,
    cancel: cancelEnquiryAction,
  },
  (token) => new Date(token.expiresAt).getTime() > Date.now(),
);

export function getLeadService(): LeadService {
  return leadService;
}

/** The CRM's visit times; null when our own hours apply. */
export function getVisitSlots(): Promise<string[] | null> {
  return visitSlotsAction();
}

let deviceStore: DeviceStore | null = null;
export function getDeviceStore(): DeviceStore {
  deviceStore ??= createLocalStorageDeviceStore();
  return deviceStore;
}

const privacyService = {
  file: fileRequestAction,
  myData: myDataAction,
  correct: correctMyDataAction,
};

export function getPrivacyService() {
  return privacyService;
}

export type * from './types';
