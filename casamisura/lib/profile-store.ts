"use client";

import { DEFAULT_PROFILE } from "./listings";
import type { HouseholdProfile } from "./types";

const KEY = "casamisura.profile.v1";

export function loadProfile(): HouseholdProfile {
  if (typeof window === "undefined") {
    return structuredClone(DEFAULT_PROFILE) as HouseholdProfile;
  }
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT_PROFILE) as HouseholdProfile;
    return { ...structuredClone(DEFAULT_PROFILE), ...JSON.parse(raw) } as HouseholdProfile;
  } catch {
    return structuredClone(DEFAULT_PROFILE) as HouseholdProfile;
  }
}

export function saveProfile(profile: HouseholdProfile): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(profile));
}

export function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}
