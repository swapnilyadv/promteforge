import type { Intent, RequestKind, StrategyId, Target } from '@promptforge/core';

export type Stage = 'cleaning' | 'checking-intent' | 'rewriting' | 'repairing';

export type ForgeResponse =
  | {
      ok: true;
      prompt: string;
      target: Target;
      /** The target's display name, e.g. "ChatGPT". */
      targetLabel: string;
      intent: Intent;
      /** The approach used, so "another way" can move to the next one. */
      strategy: { id: StrategyId; name: string };
      /** The focus of this version, if any. */
      angle?: { id: string; name: string };
      /** Which "Another way" this was (0 = the first prompt). */
      variant: number;
      /** A project to build or a plain task: decides which approaches "another way" walks through. */
      kind: RequestKind;
      /** The user's message with spelling and grammar fixed, if that changed anything. */
      cleaned?: string;
      /** 'llm' = rewritten by the model; 'offline' = built by rules because the model could not be used. */
      mode: 'llm' | 'offline';
      /** Share of the user's key words that made it into the prompt, 0..1. */
      kept: number;
      model?: string;
      warnings: string[];
    }
  | { ok: false; error: string };

export interface StatusResponse {
  running: boolean;
  models: string[];
}

export type Message =
  | { type: 'forge'; text: string; url: string }
  | { type: 'status' };

/** Messages on the long-lived 'forge' port: one request in, progress and one result out. */
export type PortIn = { type: 'forge'; text: string; url: string; strategy?: StrategyId; variant?: number };

const STRATEGY_IDS = new Set(['spec', 'cofounder', 'stepwise', 'interview', 'expert', 'critique', 'brief']);

/** Checks a message on the forge port before anything uses it. */
export function isForgeRequest(raw: unknown): raw is PortIn {
  if (!raw || typeof raw !== 'object') return false;
  const m = raw as Record<string, unknown>;
  return (
    m.type === 'forge' &&
    typeof m.text === 'string' &&
    m.text.length > 0 &&
    m.text.length <= 20_000 &&
    typeof m.url === 'string' &&
    /^https:\/\//.test(m.url) &&
    m.url.length <= 2_000 &&
    (m.strategy === undefined || (typeof m.strategy === 'string' && STRATEGY_IDS.has(m.strategy))) &&
    (m.variant === undefined || (Number.isInteger(m.variant) && (m.variant as number) >= 0 && (m.variant as number) <= 100_000))
  );
}
export type PortOut =
  | { type: 'progress'; stage: Stage; words: number; /** The end of the text written so far, for a live preview. */ tail: string }
  | { type: 'done'; result: ForgeResponse };
