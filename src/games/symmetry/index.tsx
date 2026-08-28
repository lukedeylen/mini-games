import React from 'react';
import Svg, { Polyline, Line as SvgLine, Text as SvgText } from 'react-native-svg';
import { PromptBanner } from '@/components/game/PromptBanner';
import { useAppTheme } from '@/theme';
import type { GameDefinition, RoundScore, Size } from '@/games/_engine/types';
import type { Stroke } from '@/lib/stroke';
import type { Vec } from '@/lib/geometry';
import { bandColor } from '@/components/feedback/bands';
import {
  createSymmetryRounds,
  scoreSymmetry,
  givenHalfPx,
  mirrorTargetPx,
  axisPositionPx,
  type SymmetryRound,
} from './scoring';

const toStr = (pts: Vec[]) => pts.map((p) => `${p.x},${p.y}`).join(' ');

function AxisLine({ round, size, color }: { round: SymmetryRound; size: Size; color: string }) {
  const theme = useAppTheme();
  const pos = axisPositionPx(round, size);
  const props =
    round.axis === 'vertical'
      ? { x1: pos, y1: 0, x2: pos, y2: size.height }
      : { x1: 0, y1: pos, x2: size.width, y2: pos };
  return <SvgLine {...props} stroke={color} strokeWidth={theme.drawing.referenceStrokeWidth} strokeDasharray="7 7" strokeLinecap="round" opacity={0.8} />;
}

function Reference({ round, size }: { round: SymmetryRound; size: Size }) {
  const theme = useAppTheme();
  const half = givenHalfPx(round, size);
  return (
    <Svg width={size.width} height={size.height}>
      <AxisLine round={round} size={size} color={theme.colors.inkMuted} />
      <Polyline points={toStr(half)} fill="none" stroke={theme.colors.ink} strokeWidth={theme.drawing.referenceStrokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function Reveal({ round, score, size }: { stroke: Stroke; round: SymmetryRound; score: RoundScore; size: Size }) {
  const theme = useAppTheme();
  const half = givenHalfPx(round, size);
  const target = mirrorTargetPx(round, size);
  const color = bandColor(score.band, theme.colors);
  // The player's own stroke stays visible beneath this overlay (drawn by the surface). We add
  // the ideal mirror (dashed) so the gap between "what you drew" and "the true mirror" is clear.
  return (
    <Svg width={size.width} height={size.height}>
      <AxisLine round={round} size={size} color={theme.colors.inkMuted} />
      <Polyline points={toStr(half)} fill="none" stroke={theme.colors.ink} strokeWidth={theme.drawing.referenceStrokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <Polyline points={toStr(target)} fill="none" stroke={color} strokeWidth={theme.drawing.idealStrokeWidth} strokeDasharray="6 6" strokeLinecap="round" strokeLinejoin="round" />
      <SvgText x={size.width / 2} y={20} fill={theme.colors.ink} fontSize={16} fontWeight="bold" textAnchor="middle">
        {`${Math.round(score.detail.matchPx)}px off the mirror`}
      </SvgText>
    </Svg>
  );
}

function Tile({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <SvgLine x1={20} y1={5} x2={20} y2={35} stroke="#2E44FF" strokeWidth={2} strokeDasharray="4 3" strokeLinecap="round" />
      <Polyline points="20,9 10,20 20,31" fill="none" stroke="#17181C" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      <Polyline points="20,9 30,20 20,31" fill="none" stroke="#2E44FF" strokeWidth={3} strokeDasharray="4 4" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export const symmetryGame: GameDefinition<SymmetryRound> = {
  id: 'symmetry',
  title: 'Symmetry',
  category: 'geometry',
  tagline: 'Mirror the half across the axis',
  difficulties: ['easy', 'medium', 'hard'],
  roundCount: 5,
  Tile,
  createRounds: createSymmetryRounds,
  Prompt: ({ round }) => <PromptBanner text={round.prompt} />,
  Reference,
  score: scoreSymmetry,
  Reveal,
};
