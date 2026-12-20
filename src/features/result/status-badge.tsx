"use client";

import { useApp } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
// Types only: the /sources course finder renders this in the browser, and the catalog's values would bring Zod with them.
import type { RequirementStatus } from "@/lib/catalog";
import { STATUS_TONE } from "./status-tone";

/** A requirement status as a toned tag in the reader's language; the result page and /sources use the same mapping. */
export function StatusBadge({ status }: { status: RequirementStatus }) {
  const { t } = useApp();
  const tone = STATUS_TONE[status];
  return <Badge variant={tone.badge}>{t.common.status[tone.key]}</Badge>;
}
