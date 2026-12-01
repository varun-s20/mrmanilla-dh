import { firstName, site } from "./site";

const num = site.agent.phoneIntl.replace(/\D/g, "");

/** One-tap contact links. Safe to use on the server and in the browser. */
export const links = {
  tel: `tel:${site.agent.phoneIntl}`,
  wa: (text = "") => `https://wa.me/${num}${text ? `?text=${encodeURIComponent(text)}` : ""}`,
  viber: `viber://chat?number=%2B${num}`,
  mail: (subject = "", body = "") =>
    `mailto:${site.agent.email}?subject=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ""}`,
};

export const waHello = (p: { shortTitle: string; address: string }) =>
  `Hi ${firstName}, I'm interested in the ${p.shortTitle} (${p.address}). Could you send me more details?`;

/** Client's call to action (27 Nov 2026). Opens WhatsApp, where buyers can attach their letter. */
export const LOI_CTA = "Submit your Letter of Intent, now!";
export const waLOI = (p: { shortTitle: string; address: string }) =>
  `Hi ${firstName}, I'd like to submit a Letter of Intent for the ${p.shortTitle} (${p.address}).`;
