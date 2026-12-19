import { bootstrapApplication } from "@angular/platform-browser";
import { DEFAULT_LOCALE, localeOfPath } from "../shared/locales";
import { defaultPreferences, parsePreferences } from "../shared/preferences";
import { App } from "./app/app";
import { appConfig } from "./app/app.config";
import { LOCALE, MESSAGES, PREFERENCES } from "./app/i18n/i18n";
import { loadMessages } from "./app/i18n/load";
import "./styles.css";

const locale = localeOfPath(location.pathname) ?? DEFAULT_LOCALE;

loadMessages(locale)
  .then((messages) =>
    bootstrapApplication(App, {
      providers: [
        ...appConfig.providers,
        { provide: LOCALE, useValue: locale },
        { provide: MESSAGES, useValue: messages },
        {
          provide: PREFERENCES,
          useValue: parsePreferences(document.cookie) ?? defaultPreferences(null),
        },
      ],
    }),
  )
  .catch((err: unknown) => console.error(err));
