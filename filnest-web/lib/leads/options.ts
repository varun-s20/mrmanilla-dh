/* Form choices shared by the lead forms (browser) and the server-side validation. */
import type { LeadKind, LeadStatus } from "@/lib/db/types";

export const BUYER_TYPES = ["Direct buyer (end user)", "Investor", "Developer", "Buying for a company"] as const;
export const SELLER_TYPE = "Property owner looking to sell";
export const VIEWING_TIMES = ["9:00 AM – 11:00 AM", "11:00 AM – 1:00 PM", "1:00 PM – 3:00 PM", "3:00 PM – 5:00 PM"] as const;

/** Viewings need this many days' notice. */
export const VIEWING_NOTICE_DAYS = 3;

export const LEAD_KIND_LABEL: Record<LeadKind, string> = {
  viewing: "Viewing request",
  enquiry: "Enquiry",
  contact: "Message",
};

export const LEAD_STATUSES: { value: LeadStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "viewing-booked", label: "Viewing booked" },
  { value: "offer", label: "Offer / LOI" },
  { value: "closed", label: "Closed" },
  { value: "spam", label: "Spam" },
];

export const leadStatusLabel = (s: LeadStatus) => LEAD_STATUSES.find((x) => x.value === s)?.label ?? s;
