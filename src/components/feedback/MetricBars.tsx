import React from 'react';
import { Box, Text, useAppTheme } from '@/theme';
import type { ScoreMetric } from '@/games/_engine/types';
import { useProgress } from './useProgress';
import { useReducedMotion } from './useReducedMotion';

interface Props {
  metrics: ScoreMetric[];
  resetKey?: unknown;
}

/** The "show the maths" breakdown: labelled 0–100 bars that fill in a stagger. */
export function MetricBars({ metrics, resetKey }: Props) {
  const theme = useAppTheme();
  const reduced = useReducedMotion();
  const p = useProgress(reduced ? 0 : theme.motion.duration.reveal, resetKey ?? metrics);

  return (
    <Box gap="sm" width="100%">
      {metrics.map((m, i) => {
        // Simple stagger: each bar starts a little after the previous.
        const start = i * 0.1;
        const local = Math.max(0, Math.min(1, (p - start) / (1 - start || 1)));
        const pct = Math.round(m.value * local);
        return (
          <Box key={m.key} gap="xs">
            <Box flexDirection="row" justifyContent="space-between">
              <Text variant="label" color="inkMuted">
                {m.label}
              </Text>
              <Text variant="label" color="ink">
                {pct}
              </Text>
            </Box>
            <Box height={8} borderRadius="pill" backgroundColor="canvas" overflow="hidden">
              <Box
                height={8}
                borderRadius="pill"
                backgroundColor="accent"
                style={{ width: `${pct}%` }}
              />
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
