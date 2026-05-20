"use client";

import { isAppleMobile } from "@/lib/heic-file-picker";
import { useSyncExternalStore } from "react";

export function useAppleMobile(): boolean {
  return useSyncExternalStore(
    () => () => {},
    isAppleMobile,
    () => false,
  );
}
