"use client";

import { useEffect } from "react";
import { startSync } from "@/services/sync";
import "@/services/questions/packs";

/** Liga a sincronização com a conta e carrega os pacotes de questões assim que o app abre. */
export function SyncBoot() {
  useEffect(() => {
    startSync();
  }, []);
  return null;
}
