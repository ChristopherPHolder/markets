import { Context, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";
import type { ContactInput } from "../../shared/domain";

/** Normalize optional free-text fields: blank strings are stored as NULL. */
const optional = (value: string | null): string | null => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  /** Store a message from the site's contact form. */
  const createContact = Effect.fn("MessagesRepo.createContact")(function* (input: ContactInput) {
    yield* sql`INSERT INTO contact_messages ${sql.insert({
      id: crypto.randomUUID(),
      name: input.name.trim(),
      email: input.email.trim(),
      phone: optional(input.phone),
      subject: optional(input.subject),
      message: input.message.trim(),
    })}`;
  });

  return { createContact } as const;
});

export class MessagesRepo extends Context.Service<MessagesRepo, Effect.Success<typeof make>>()(
  "MessagesRepo",
  { make },
) {
  static readonly layer = Layer.effect(this, make);
}
