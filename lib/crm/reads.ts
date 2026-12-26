/** What the CRM's read calls answer, taken field by field: anything odd is left out. */

export interface CrmAdvisorRow {
  id: string;
  name: string;
  phoneE164: string;
  whatsappE164: string;
  projectSlugs: string[];
}

const E164 = /^\+\d{8,15}$/;
const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null);
const number = (value: unknown) => {
  const found = text(value);
  return found && E164.test(found) ? found : null;
};

export function slotsFrom(reply: unknown): string[] {
  const slots = (reply as { slots?: unknown } | null)?.slots;
  return Array.isArray(slots) ? slots.filter((s): s is string => typeof s === 'string') : [];
}

/** Active advisors with a number to call. */
export function advisorsFrom(reply: unknown): CrmAdvisorRow[] {
  if (!Array.isArray(reply)) return [];
  return reply.flatMap((row) => {
    const a = (row ?? {}) as Record<string, unknown>;
    const id = text(a.id);
    const name = text(a.name);
    const phone = number(a.phone);
    if (!id || !name || !phone || a.active !== true) return [];
    return [
      {
        id,
        name: name.slice(0, 80),
        phoneE164: phone,
        whatsappE164: number(a.whatsapp) ?? phone,
        projectSlugs: Array.isArray(a.projectSlugs)
          ? a.projectSlugs.filter((s): s is string => typeof s === 'string')
          : [],
      },
    ];
  });
}

/** One named for this project, else one for every project (an empty list). */
export function advisorFor(rows: CrmAdvisorRow[], slug: string): CrmAdvisorRow | null {
  return (
    rows.find((a) => a.projectSlugs.includes(slug)) ??
    rows.find((a) => !a.projectSlugs.length) ??
    null
  );
}
