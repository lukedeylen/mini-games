import React from 'react';
import Svg, { Circle } from 'react-native-svg';
import { Box, Text, useAppTheme } from '@/theme';
import type { Band } from '@/games/_engine/types';
import { useProgress } from './useProgress';
import { useReducedMotion } from './useReducedMotion';
import { bandColor } from './bands';

interface Props {
  score: number; // 0–100
  band: Band;
  size?: number;
  resetKey?: unknown;
}

/** Animated ring that fills to the score, with a count-up numeral in Space Grotesk. */
export function ScoreDial({ score, band, size = 160, resetKey = score }: Props) {
  const theme = useAppTheme();
  const reduced = useReducedMotion();
  const p = useProgress(reduced ? 0 : theme.motion.duration.reveal, resetKey);
  const shown = Math.round(score * p);
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const frac = (score / 100) * p;
  const color = bandColor(band, theme.colors);

  return (
    <Box width={size} height={size} alignItems="center" justifyContent="center">
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={theme.colors.hairline} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - frac)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={{ fontFamily: theme.fonts.display, fontSize: 44, color: theme.colors.ink }}>
        {shown}
      </Text>
    </Box>
  );
}
