import { Context, Effect, Layer, Option } from "effect";
import { HttpServerRequest } from "effect/http";

/** An email the site sends: password resets and notifications. */
export interface Mail {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly html: string;
  readonly replyTo?: { readonly name: string; readonly email: string };
}

/** Optional bindings and vars for sending email (see "Email" in the app's README). */
export interface MailEnv {
  /** Cloudflare Email Service binding (`send_email` in `wrangler.jsonc`). */
  readonly EMAIL?: SendEmail;
  /** Sender address on a domain onboarded to Email Service, e.g. `no-reply@example.com`. */
  readonly MAIL_FROM?: string;
  /** Where contact form messages go. */
  readonly CONTACT_EMAIL?: string;
}

export interface MailerService {
  /** Where the site's own notifications go (contact forms), if configured. */
  readonly contactAddress: string | null;
  /** Sends an email. Never fails: a send error is logged, so it can't break the request. */
  readonly send: (mail: Mail) => Effect.Effect<void>;
}

/** The site origin of the current API request, for links in emails. */
export const requestOrigin = Effect.map(HttpServerRequest.HttpServerRequest, (request) => {
  if (URL.canParse(request.originalUrl)) return new URL(request.originalUrl).origin;
  return Option.match(HttpServerRequest.toURL(request), {
    onNone: () => "",
    onSome: (url) => url.origin,
  });
});

/** Sends email through Cloudflare Email Service, or logs it when that isn't configured. */
export class Mailer extends Context.Service<Mailer, MailerService>()("Mailer") {
  /** `senderName` is the display name on every email, e.g. the site's name. */
  static readonly layer = (env: MailEnv, senderName: string) =>
    Layer.succeed(this, make(env, senderName));
}

const make = (env: MailEnv, senderName: string): MailerService => {
  const binding = env.EMAIL;
  const from = env.MAIL_FROM?.trim();
  const contactAddress = env.CONTACT_EMAIL?.trim() || null;

  if (!binding || !from) {
    return {
      contactAddress,
      send: (mail) =>
        // In dev, print the mail (password reset links included) so flows can be tried
        // locally. In production, never log message bodies: they can hold reset tokens.
        import.meta.env?.DEV
          ? Effect.logInfo(`[mail] to ${mail.to}: ${mail.subject}\n${mail.text}`)
          : Effect.logWarning(
              `Email isn't configured (EMAIL binding and MAIL_FROM); not sending "${mail.subject}".`,
            ),
    };
  }

  return {
    contactAddress,
    send: (mail) =>
      Effect.tryPromise(() =>
        binding.send({
          from: { name: senderName, email: from },
          to: mail.to,
          subject: mail.subject,
          text: mail.text,
          html: mail.html,
          ...(mail.replyTo ? { replyTo: mail.replyTo } : {}),
        }),
      ).pipe(
        Effect.asVoid,
        Effect.catchCause((cause) => Effect.logError(`Sending "${mail.subject}" failed`, cause)),
      ),
  };
};
