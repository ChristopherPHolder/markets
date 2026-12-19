import type { Mail } from "@markets/platform/mailer";

/**
 * Notifications about enquiries. They come from the site's own address, never the buyer's or
 * the seller's, and never show either side's email: replies go through the inbox on Equine.
 * They are in English for now; the inbox itself is in every language.
 */

const escapeHtml = (value: string) =>
  value.replace(
    /[<>&'"]/g,
    (ch) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&#39;", '"': "&quot;" })[ch]!,
  );

const paragraphs = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");

const layout = (body: string) => `<!doctype html>
<html lang="en"><body style="margin:0;padding:24px;background:#f6f3ec;font-family:Arial,Helvetica,sans-serif;color:#17140f">
<div style="max-width:560px;margin:0 auto;padding:28px;background:#fffdf8;border-radius:12px">
<p style="margin:0 0 20px;font-weight:bold;font-size:18px">Equine</p>
${body}
</div></body></html>`;

const button = (href: string, label: string) =>
  `<p style="margin:24px 0"><a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 22px;background:#173628;color:#fff;border-radius:999px;font-weight:bold;text-decoration:none">${escapeHtml(label)}</a></p>`;

/** Tells a seller (or a signed-in buyer) that the other side wrote. */
export function messageEmail(input: {
  readonly to: { readonly name: string; readonly email: string };
  readonly from: string;
  readonly subject: string;
  readonly message: string;
  readonly threadUrl: string;
  readonly firstMessage: boolean;
}): Mail {
  const about = input.firstMessage
    ? `${input.from} sent you an enquiry about "${input.subject}" on Equine.`
    : `${input.from} replied about "${input.subject}" on Equine.`;
  return {
    to: input.to.email,
    subject: input.firstMessage
      ? `New enquiry about "${input.subject}"`
      : `New message about "${input.subject}"`,
    text: [
      `Hello ${input.to.name},`,
      "",
      about,
      "",
      input.message,
      "",
      `Read and reply in your messages: ${input.threadUrl}`,
    ].join("\n"),
    html: layout(
      `<p>Hello ${escapeHtml(input.to.name)},</p>
<p>${escapeHtml(about)}</p>
<hr style="border:0;border-top:1px solid #e2dbcd;margin:18px 0">
${paragraphs(input.message)}
${button(input.threadUrl, "Read and reply")}
<p style="color:#776f63;font-size:14px">Equine passes messages between buyers and sellers. The sale is between you and them.</p>`,
    ),
  };
}

/** Tells a buyer who wrote without an account that the seller replied. */
export function replyToGuestEmail(input: {
  readonly to: { readonly name: string; readonly email: string };
  readonly seller: string;
  readonly subject: string;
  readonly message: string;
  readonly subjectUrl: string;
}): Mail {
  return {
    to: input.to.email,
    subject: `${input.seller} replied about "${input.subject}"`,
    text: [
      `Hello ${input.to.name},`,
      "",
      `${input.seller} replied to your enquiry about "${input.subject}" (${input.subjectUrl}):`,
      "",
      input.message,
      "",
      "To answer, send them another message from the same page. Sign up with this email to follow your conversations on Equine.",
    ].join("\n"),
    html: layout(
      `<p>Hello ${escapeHtml(input.to.name)},</p>
<p>${escapeHtml(input.seller)} replied to your enquiry about <a href="${escapeHtml(input.subjectUrl)}">${escapeHtml(input.subject)}</a>:</p>
<hr style="border:0;border-top:1px solid #e2dbcd;margin:18px 0">
${paragraphs(input.message)}
<p style="color:#776f63;font-size:14px">To answer, send them another message from the same page. Equine passes messages between buyers and sellers; the sale is between you and them.</p>`,
    ),
  };
}
