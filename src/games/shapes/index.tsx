import React from 'react';
import Svg, { Circle as SvgCircle, Polyline, Line as SvgLine } from 'react-native-svg';
import { PromptBanner } from '@/components/game/PromptBanner';
import { useAppTheme } from '@/theme';
import type { GameDefinition, RoundScore, Size } from '@/games/_engine/types';
import { toVecs, type Stroke } from '@/lib/stroke';
import { fitCircle, detectCorners } from '@/lib/geometry';
import { bandColor } from '@/components/feedback/bands';
import { createShapesRounds, scoreShapes, type ShapesRound } from './scoring';

function Reveal({ stroke, round, score, size }: { stroke: Stroke; round: ShapesRound; score: RoundScore; size: Size }) {
  const theme = useAppTheme();
  const vecs = toVecs(stroke);
  const color = bandColor(score.band, theme.colors);

  if (round.kind === 'circle') {
    const { center, radius } = fitCircle(vecs);
    return (
      <Svg width={size.width} height={size.height}>
        <SvgCircle cx={center.x} cy={center.y} r={radius} stroke={color} strokeWidth={theme.drawing.idealStrokeWidth} strokeDasharray="6 6" fill="none" />
        <SvgCircle cx={center.x} cy={center.y} r={3} fill={theme.colors.ink} />
        <SvgLine x1={center.x} y1={center.y} x2={center.x + radius} y2={center.y} stroke={theme.colors.inkMuted} strokeWidth={1} />
      </Svg>
    );
  }

  const n = round.kind === 'triangle' ? 3 : round.kind === 'pentagon' ? 5 : round.kind === 'hexagon' ? 6 : 4;
  const corners = detectCorners(vecs, n);
  const pts = corners.map((c) => `${c.x},${c.y}`).join(' ');
  const closed = corners.length ? `${pts} ${corners[0].x},${corners[0].y}` : '';
  return (
    <Svg width={size.width} height={size.height}>
      <Polyline points={closed} fill="none" stroke={color} strokeWidth={theme.drawing.idealStrokeWidth} strokeDasharray="6 6" />
      {corners.map((c, i) => (
        <SvgCircle key={i} cx={c.x} cy={c.y} r={5} fill={theme.colors.accent} />
      ))}
    </Svg>
  );
}

function Tile({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <SvgCircle cx={15} cy={16} r={9} stroke="#2E44FF" strokeWidth={3} fill="none" />
      <Polyline points="20,22 32,22 32,34 20,34 20,22" fill="none" stroke="#17181C" strokeWidth={3} strokeLinejoin="round" />
    </Svg>
  );
}

export const shapesGame: GameDefinition<ShapesRound> = {
  id: 'shapes',
  title: 'Shapes',
  category: 'geometry',
  tagline: 'Draw the shape as accurately as you can',
  difficulties: ['easy', 'medium', 'hard'],
  roundCount: 5,
  Tile,
  createRounds: createShapesRounds,
  Prompt: ({ round }) => <PromptBanner text={round.prompt} />,
  Reference: () => null,
  score: scoreShapes,
  Reveal,
};
