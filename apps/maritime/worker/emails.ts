import type { ContactInput, ListingMessageInput } from "../shared/domain";
import { RESET_MINUTES } from "./repos/accounts";
import type { Mail } from "@markets/platform/mailer";

const escapeHtml = (value: string) =>
  value.replace(
    /[<>&'"]/g,
    (ch) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&#39;", '"': "&quot;" })[ch]!,
  );

/** Plain paragraphs, with the user's line breaks kept. */
const paragraphs = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");

const layout = (body: string) => `<!doctype html>
<html lang="es"><body style="margin:0;padding:24px;background:#f4f6fa;font-family:Arial,Helvetica,sans-serif;color:#0b2545">
<div style="max-width:560px;margin:0 auto;padding:28px;background:#fff;border-radius:12px">
<p style="margin:0 0 20px;font-weight:bold;font-size:18px">Mexico Marino</p>
${body}
</div></body></html>`;

const button = (href: string, label: string) =>
  `<p style="margin:24px 0"><a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 22px;background:#ffc800;color:#0b2545;border-radius:8px;font-weight:bold;text-decoration:none">${escapeHtml(label)}</a></p>`;

const details = (rows: ReadonlyArray<readonly [string, string | null]>) =>
  rows
    .filter((row): row is readonly [string, string] => Boolean(row[1]))
    .map(([label, value]) => `<p style="margin:4px 0"><b>${label}:</b> ${escapeHtml(value)}</p>`)
    .join("");

const detailsText = (rows: ReadonlyArray<readonly [string, string | null]>) =>
  rows
    .filter(([, value]) => Boolean(value))
    .map(([label, value]) => `${label}: ${value}`)
    .join("\n");

export function passwordResetEmail(to: { name: string; email: string }, link: string): Mail {
  return {
    to: to.email,
    subject: "Restablece tu contraseña de Mexico Marino",
    text: [
      `Hola ${to.name}:`,
      "",
      "Recibimos una solicitud para restablecer la contraseña de tu cuenta en Mexico Marino. Abre este enlace para elegir una nueva:",
      "",
      link,
      "",
      `El enlace vence en ${RESET_MINUTES} minutos y solo funciona una vez. Si no lo pediste tú, ignora este correo: tu contraseña no cambiará.`,
    ].join("\n"),
    html: layout(
      `<p>Hola ${escapeHtml(to.name)}:</p>
<p>Recibimos una solicitud para restablecer la contraseña de tu cuenta en Mexico Marino.</p>
${button(link, "Elegir nueva contraseña")}
<p style="color:#5b6b82;font-size:14px">El enlace vence en ${RESET_MINUTES} minutos y solo funciona una vez. Si no lo pediste tú, ignora este correo: tu contraseña no cambiará.</p>`,
    ),
  };
}

export function contactEmail(to: string, input: ContactInput): Mail {
  const subject = input.subject?.trim() || "Mensaje desde el sitio";
  const rows = [
    ["Nombre", input.name.trim()],
    ["Correo", input.email.trim()],
    ["Teléfono", input.phone?.trim() || null],
    ["Asunto", input.subject?.trim() || null],
  ] as const;
  return {
    to,
    subject: `Contacto: ${subject}`,
    replyTo: { name: input.name.trim(), email: input.email.trim() },
    text: `${detailsText(rows)}\n\n${input.message.trim()}`,
    html: layout(
      `<p>Nuevo mensaje desde el formulario de contacto.</p>${details(rows)}<hr style="border:0;border-top:1px solid #e3e8f0;margin:18px 0">${paragraphs(input.message.trim())}`,
    ),
  };
}

export function listingMessageEmail(
  seller: { name: string; email: string },
  listing: { title: string; url: string },
  input: ListingMessageInput,
  inboxUrl: string,
): Mail {
  const rows = [
    ["Nombre", input.name.trim()],
    ["Correo", input.email.trim()],
    ["Teléfono", input.phone?.trim() || null],
  ] as const;
  return {
    to: seller.email,
    subject: `Nuevo mensaje sobre "${listing.title}"`,
    replyTo: { name: input.name.trim(), email: input.email.trim() },
    text: [
      `Hola ${seller.name}:`,
      "",
      `${input.name.trim()} te escribió sobre tu anuncio "${listing.title}" (${listing.url}).`,
      "",
      detailsText(rows),
      "",
      input.message.trim(),
      "",
      `Responde a este correo para contestarle, o ve tus mensajes en ${inboxUrl}`,
    ].join("\n"),
    html: layout(
      `<p>Hola ${escapeHtml(seller.name)}:</p>
<p>${escapeHtml(input.name.trim())} te escribió sobre tu anuncio <a href="${escapeHtml(listing.url)}">${escapeHtml(listing.title)}</a>.</p>
${details(rows)}
<hr style="border:0;border-top:1px solid #e3e8f0;margin:18px 0">
${paragraphs(input.message.trim())}
${button(inboxUrl, "Ver mis mensajes")}
<p style="color:#5b6b82;font-size:14px">Responde a este correo para contestarle directamente.</p>`,
    ),
  };
}
