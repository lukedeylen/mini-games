import React from 'react';
import Svg, { Polygon, Polyline, Line as SvgLine, Text as SvgText } from 'react-native-svg';
import { PromptBanner } from '@/components/game/PromptBanner';
import { useAppTheme } from '@/theme';
import type { GameDefinition, RoundScore, Size } from '@/games/_engine/types';
import { toVecs, type Stroke } from '@/lib/stroke';
import { resampleOpen, splitPolygonByPolyline } from '@/lib/geometry';
import { scaleShape } from '@/lib/shapes';
import { bandColor } from '@/components/feedback/bands';
import { createDivideRounds, scoreDivide, validateDivide, CUT_MAX_NODES, type DivideRound } from './scoring';
import { buildDailyDivideRound, DAILY_DIFFICULTY } from './daily';

const toStr = (pts: { x: number; y: number }[]) => pts.map((p) => `${p.x},${p.y}`).join(' ');

function Reference({ round, size }: { round: DivideRound; size: Size }) {
  const theme = useAppTheme();
  const poly = scaleShape(round.shape.points, size.width);
  return (
    <Svg width={size.width} height={size.height}>
      <Polygon points={toStr(poly)} fill={theme.colors.accentWash} stroke={theme.colors.ink} strokeWidth={theme.drawing.referenceStrokeWidth} strokeLinejoin="round" />
    </Svg>
  );
}

function Reveal({ stroke, round, score, size }: { stroke: Stroke; round: DivideRound; score: RoundScore; size: Size }) {
  const theme = useAppTheme();
  const poly = scaleShape(round.shape.points, size.width);
  const path = resampleOpen(toVecs(stroke), CUT_MAX_NODES);
  const split = splitPolygonByPolyline(poly, path);
  const color = bandColor(score.band, theme.colors);
  const pos = Math.round(score.detail.positivePct);
  const neg = Math.round(score.detail.negativePct);

  return (
    <Svg width={size.width} height={size.height}>
      {/* Whole shape faintly filled, then one real sub-region tinted with the accent so the
          two halves read against each other — works the same for a straight or curved cut. */}
      <Polygon points={toStr(poly)} fill={theme.colors.ink} opacity={0.1} />
      {split ? <Polygon points={toStr(split.regionA)} fill={theme.colors.accent} opacity={0.28} /> : null}
      <Polygon points={toStr(poly)} fill="none" stroke={theme.colors.ink} strokeWidth={theme.drawing.referenceStrokeWidth} strokeLinejoin="round" />
      {/* The player's actual cut path, exactly as drawn. */}
      <Polyline points={toStr(toVecs(stroke))} fill="none" stroke={color} strokeWidth={theme.drawing.userStrokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <SvgText x={size.width * 0.5} y={20} fill={theme.colors.ink} fontSize={16} fontWeight="bold" textAnchor="middle">
        {`${pos}% / ${neg}%`}
      </SvgText>
    </Svg>
  );
}

function Tile({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Polygon points="8,10 32,10 32,30 8,30" fill="#EAECFF" stroke="#17181C" strokeWidth={3} strokeLinejoin="round" />
      <SvgLine x1={20} y1={4} x2={20} y2={36} stroke="#2E44FF" strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

export const divideGame: GameDefinition<DivideRound> = {
  id: 'divide',
  title: 'Divide in Half',
  category: 'geometry',
  tagline: 'One cut, two equal halves',
  difficulties: ['easy', 'medium', 'hard'],
  roundCount: 5,
  // The flagship daily (docs/06): one surprise shape a day, one cut, reusing all of the scoring
  // and reveal below. `daily.build` is a pure, guarded function of the day seed.
  daily: {
    rounds: 1,
    difficulty: DAILY_DIFFICULTY,
    build: (daySeed) => [buildDailyDivideRound(daySeed)],
  },
  Tile,
  createRounds: createDivideRounds,
  Prompt: ({ round }) => <PromptBanner text={round.prompt} />,
  Reference,
  validate: validateDivide,
  score: scoreDivide,
  Reveal,
};
