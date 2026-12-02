import { create } from 'zustand';
import type { AppGateDecision } from './version-gate';

interface StatusGateState {
  decision: AppGateDecision;
  onlineBlocked: boolean;
  blockReason: string;
  setDecision: (decision: AppGateDecision) => void;
}

function getBlockReason(decision: AppGateDecision): string {
  if (decision.kind === 'maintenance') return decision.message;
  if (decision.kind === 'force-update') {
    return `Please update Dicey to version ${decision.minVersion} or newer to continue playing online.`;
  }
  return '';
}

export const useStatusGate = create<StatusGateState>((set) => ({
  decision: { kind: 'ok' },
  onlineBlocked: false,
  blockReason: '',
  setDecision: (decision) =>
    set({
      decision,
      onlineBlocked: decision.kind === 'maintenance' || decision.kind === 'force-update',
      blockReason: getBlockReason(decision),
    }),
}));
