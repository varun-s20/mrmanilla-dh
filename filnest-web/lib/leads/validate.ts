import "server-only";
import { z } from "zod";
import { BUYER_TYPES, SELLER_TYPE, VIEWING_NOTICE_DAYS, VIEWING_TIMES } from "./options";

/** Today's date in Manila as yyyy-mm-dd, plus `days`. */
export function manilaDate(days = 0): string {
  const d = new Date(Date.now() + days * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(d);
}

const text = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  text(max)
    .optional()
    .transform((v) => v || null);

const phone = z
  .string()
  .trim()
  .max(40)
  .refine((v) => /^[+\d(][\d\s().-]*$/.test(v), "invalid")
  .refine((v) => {
    const digits = v.replace(/\D/g, "").length;
    return digits >= 10 && digits <= 15;
  }, "invalid");

/** Everything a lead form posts. Field names match the inputs in components/LeadForm.tsx. */
export const leadSchema = z
  .object({
    variant: z.enum(["viewing", "enquiry", "contact"]),
    // Context fields are trimmed to size rather than rejected: the visitor can't see or fix them.
    property: z.string().optional().transform((v) => v?.trim().slice(0, 120)),
    page: z.string().optional().transform((v) => v?.trim().slice(0, 500)),
    // Collapse line breaks and runs of spaces: the name goes into email subjects.
    name: text(120)
      .min(2)
      .transform((v) => v.replace(/\s+/g, " ")),
    phone,
    email: z
      .union([z.literal(""), z.email().max(254)])
      .optional()
      .transform((v) => v || null),
    buyer: z
      .union([z.enum(BUYER_TYPES), z.literal(SELLER_TYPE), z.literal("")])
      .optional()
      .transform((v) => v || null),
    date: z.union([z.iso.date(), z.literal("")]).optional(),
    time: z.union([z.enum(VIEWING_TIMES), z.literal("")]).optional(),
    message: optionalText(2000),
    consent: z.literal("on"),
  })
  .superRefine((v, ctx) => {
    if (v.variant === "viewing") {
      // One day of slack for visitors in other time zones; the form itself asks for three.
      const earliest = manilaDate(VIEWING_NOTICE_DAYS - 1);
      if (!v.date || v.date < earliest || v.date > manilaDate(365)) ctx.addIssue({ code: "custom", path: ["date"], message: "invalid" });
      if (!v.time) ctx.addIssue({ code: "custom", path: ["time"], message: "invalid" });
    }
    if (v.variant === "contact" && !v.message) ctx.addIssue({ code: "custom", path: ["message"], message: "invalid" });
  });

export type LeadInput = z.output<typeof leadSchema>;
