import type { PlateSource } from './plate';

export type ScanDraft = {
  /** Data URI held only in JS memory; never written to storage. */
  preview: string;
  plate: string;
  source: PlateSource;
  capturedAt: string;
};

let current: ScanDraft | null = null;

export function setScanDraft(draft: ScanDraft): void {
  current = draft;
}

export function getScanDraft(): ScanDraft | null {
  return current;
}

export function clearScanDraft(): void {
  current = null;
}
