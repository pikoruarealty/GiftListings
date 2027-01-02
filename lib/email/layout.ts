/** One plain layout for every message we email, as HTML and as text. */
import type { Email } from './brevo';

const escape = (value: string) =>
  value.replace(/[&<>"]/g, (c) => `&${{ '&': 'amp', '<': 'lt', '>': 'gt', '"': 'quot' }[c]};`);

export interface EmailBlock {
  text: string;
  /** Drawn as a section's heading. */
  heading?: boolean;
  /** A link under the text. */
  link?: { label: string; href: string };
  /** Pictures under the text, at public addresses. */
  images?: { src: string; alt: string }[];
}

export function plainEmail(subject: string, blocks: EmailBlock[]): Email {
  const html = blocks
    .map((b) => {
      const images = (b.images ?? [])
        .map(
          (i) =>
            `<br><img src="${escape(i.src)}" alt="${escape(i.alt)}" style="display:block;width:100%;max-width:560px;height:auto;margin-top:8px;border-radius:6px">`,
        )
        .join('');
      const link = b.link
        ? `<br><a href="${escape(b.link.href)}" style="color:#2B45D4;font-weight:bold">${escape(b.link.label)}</a>`
        : '';
      if (b.heading) {
        return `<h2 style="margin:24px 0 12px;font-size:18px;border-bottom:1px solid #d9dcdf;padding-bottom:6px">${escape(b.text)}</h2>`;
      }
      return `<p style="margin:0 0 16px">${escape(b.text).replace(/\n/g, '<br>')}${images}${link}</p>`;
    })
    .join('');
  return {
    subject,
    html: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1f2426;max-width:560px">${html}</div>`,
    text: blocks
      .map((b) => (b.link ? `${b.text}\n${b.link.label}: ${b.link.href}` : b.text))
      .join('\n\n'),
  };
}
