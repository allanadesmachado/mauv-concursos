"use client";

import { integrations, type IntegrationInfo } from "./integrations";
import { useServerStatus } from "./server-status";
import { useSyncStore } from "./sync";
import { usePackStore } from "./questions/packs";

export function useIntegrations(): IntegrationInfo[] {
  const status = useServerStatus();
  const email = useSyncStore((s) => s.user?.email ?? null);
  const packCount = usePackStore((s) => s.packs.length);
  return integrations({ ai: status.ai, signedInAs: email, packCount });
}
