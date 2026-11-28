// Browser-side error reporting (runs before the app becomes interactive). See lib/monitoring.ts.
import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "@/lib/monitoring";
import { installTranslateGuard } from "@/lib/translateGuard";

// Before React hydrates, so Google Translate can't crash the page (see lib/translateGuard.ts).
installTranslateGuard();

Sentry.init(sentryOptions);
