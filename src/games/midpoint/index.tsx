import React from 'react';
import Svg, { Polygon, Line as SvgLine, Circle as SvgCircle, Text as SvgText } from 'react-native-svg';
import { PromptBanner } from '@/components/game/PromptBanner';
import { useAppTheme } from '@/theme';
import type { GameDefinition, RoundScore, Size } from '@/games/_engine/types';
import type { Stroke } from '@/lib/stroke';
import type { Vec } from '@/lib/geometry';
import { scaleShape } from '@/lib/shapes';
import { bandColor } from '@/components/feedback/bands';
import { createMidpointRounds, scoreMidpoint, trueCentrePx, markPx, type MidpointRound } from './scoring';

const toStr = (pts: Vec[]) => pts.map((p) => `${p.x},${p.y}`).join(' ');

function Reference({ round, size }: { round: MidpointRound; size: Size }) {
  const theme = useAppTheme();
  const poly = scaleShape(round.shape.points, size.width);
  return (
    <Svg width={size.width} height={size.height}>
      <Polygon points={toStr(poly)} fill={theme.colors.accentWash} stroke={theme.colors.ink} strokeWidth={theme.drawing.referenceStrokeWidth} strokeLinejoin="round" />
    </Svg>
  );
}

function Reveal({ stroke, round, score, size }: { stroke: Stroke; round: MidpointRound; score: RoundScore; size: Size }) {
  const theme = useAppTheme();
  const poly = scaleShape(round.shape.points, size.width);
  const truth = trueCentrePx(round, size);
  const mark = markPx(stroke);
  const color = bandColor(score.band, theme.colors);
  const arm = 9;

  return (
    <Svg width={size.width} height={size.height}>
      <Polygon points={toStr(poly)} fill="none" stroke={theme.colors.ink} strokeWidth={theme.drawing.referenceStrokeWidth} strokeLinejoin="round" />

      {/* Gap between the mark and the true centre = the score, made visible. */}
      <SvgLine x1={mark.x} y1={mark.y} x2={truth.x} y2={truth.y} stroke={color} strokeWidth={theme.drawing.userStrokeWidth} strokeDasharray="4 4" strokeLinecap="round" />

      {/* True centre: a crosshair. */}
      <SvgLine x1={truth.x - arm} y1={truth.y} x2={truth.x + arm} y2={truth.y} stroke={theme.colors.ink} strokeWidth={2} strokeLinecap="round" />
      <SvgLine x1={truth.x} y1={truth.y - arm} x2={truth.x} y2={truth.y + arm} stroke={theme.colors.ink} strokeWidth={2} strokeLinecap="round" />

      {/* The player's mark. */}
      <SvgCircle cx={mark.x} cy={mark.y} r={6} fill={theme.colors.accent} />

      <SvgText x={size.width / 2} y={20} fill={theme.colors.ink} fontSize={16} fontWeight="bold" textAnchor="middle">
        {`${Math.round(score.detail.errorPx)}px from centre`}
      </SvgText>
    </Svg>
  );
}

function Tile({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Polygon points="8,8 32,8 32,32 8,32" fill="#EAECFF" stroke="#17181C" strokeWidth={3} strokeLinejoin="round" />
      <SvgLine x1={14} y1={20} x2={26} y2={20} stroke="#2E44FF" strokeWidth={2} strokeLinecap="round" />
      <SvgLine x1={20} y1={14} x2={20} y2={26} stroke="#2E44FF" strokeWidth={2} strokeLinecap="round" />
      <SvgCircle cx={20} cy={20} r={3.5} fill="#2E44FF" />
    </Svg>
  );
}

export const midpointGame: GameDefinition<MidpointRound> = {
  id: 'midpoint',
  title: 'Midpoint',
  category: 'geometry',
  tagline: 'Tap the exact centre',
  difficulties: ['easy', 'medium', 'hard'],
  roundCount: 5,
  input: 'tap',
  Tile,
  createRounds: createMidpointRounds,
  Prompt: ({ round }) => <PromptBanner text={round.prompt} />,
  Reference,
  score: scoreMidpoint,
  Reveal,
};
