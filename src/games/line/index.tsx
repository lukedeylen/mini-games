import React from 'react';
import Svg, { Line as SvgLine, Circle as SvgCircle, Text as SvgText } from 'react-native-svg';
import { PromptBanner } from '@/components/game/PromptBanner';
import { useAppTheme } from '@/theme';
import type { GameDefinition, RoundScore, Size } from '@/games/_engine/types';
import { toVecs, type Stroke } from '@/lib/stroke';
import { fitLine, dist, toRadians } from '@/lib/geometry';
import { bandColor } from '@/components/feedback/bands';
import {
  createLineRounds,
  scoreLine,
  measuredAngleAbove,
  ANGLE_GUIDE_END_X,
  type LineRound,
} from './scoring';

function endpoints(cx: number, cy: number, angleRad: number, half: number) {
  const dx = Math.cos(angleRad) * half;
  const dy = Math.sin(angleRad) * half;
  return { x1: cx - dx, y1: cy - dy, x2: cx + dx, y2: cy + dy };
}

/** The guide + vertex dot shared by the angle-kind reference and reveal. */
function AngleGuide({ round, size, color }: { round: LineRound; size: Size; color: string }) {
  const theme = useAppTheme();
  const vx = round.vertex!.x * size.width;
  const vy = round.vertex!.y * size.height;
  const endX = ANGLE_GUIDE_END_X * size.width;
  return (
    <>
      <SvgLine x1={vx} y1={vy} x2={endX} y2={vy} stroke={color} strokeWidth={theme.drawing.referenceStrokeWidth} strokeLinecap="round" />
      <SvgCircle cx={vx} cy={vy} r={9} fill={theme.colors.accentWash} stroke={theme.colors.accent} strokeWidth={3} />
    </>
  );
}

function Reference({ round, size }: { round: LineRound; size: Size }) {
  const theme = useAppTheme();

  if (round.kind === 'angle' && round.vertex) {
    return (
      <Svg width={size.width} height={size.height}>
        <AngleGuide round={round} size={size} color={theme.colors.ink} />
      </Svg>
    );
  }

  if (!round.showReference) return null;
  const e = endpoints(size.width / 2, size.height / 2, round.refAngleRad, size.width * 0.38);
  return (
    <Svg width={size.width} height={size.height}>
      <SvgLine {...e} stroke={theme.colors.ink} strokeWidth={theme.drawing.referenceStrokeWidth} strokeLinecap="round" />
    </Svg>
  );
}

function Reveal({ stroke, round, score, size }: { stroke: Stroke; round: LineRound; score: RoundScore; size: Size }) {
  const theme = useAppTheme();
  const color = bandColor(score.band, theme.colors);

  // --- Angle kind: vertex-anchored rays ---
  if (round.kind === 'angle' && round.vertex) {
    const vx = round.vertex.x * size.width;
    const vy = round.vertex.y * size.height;
    const L = size.width * 0.5;
    const measured = measuredAngleAbove(stroke, { x: vx, y: vy });
    const target = round.angleAboveDeg ?? 0;
    // target ray (above the guide → negative screen angle)
    const tRad = toRadians(target);
    const targetEnd = { x: vx + L * Math.cos(tRad), y: vy - L * Math.sin(tRad) };
    // player's ray tip (endpoint farthest from vertex)
    const vecs = toVecs(stroke);
    const tip = dist(vecs[0], { x: vx, y: vy }) >= dist(vecs[vecs.length - 1], { x: vx, y: vy }) ? vecs[0] : vecs[vecs.length - 1];

    return (
      <Svg width={size.width} height={size.height}>
        <AngleGuide round={round} size={size} color={theme.colors.ink} />
        <SvgLine x1={vx} y1={vy} x2={targetEnd.x} y2={targetEnd.y} stroke={color} strokeWidth={theme.drawing.idealStrokeWidth} strokeDasharray="6 6" />
        <SvgLine x1={vx} y1={vy} x2={tip.x} y2={tip.y} stroke={theme.colors.accent} strokeWidth={theme.drawing.userStrokeWidth} strokeLinecap="round" />
        <SvgText x={size.width / 2} y={20} fill={theme.colors.ink} fontSize={16} fontWeight="bold" textAnchor="middle">
          {`${Math.round(measured)}° · aim ${target}°`}
        </SvgText>
      </Svg>
    );
  }

  // --- Orientation kinds: fitted line vs target orientation ---
  const line = fitLine(toVecs(stroke));
  const cx = line.point.x;
  const cy = line.point.y;
  const half = size.width * 0.42;
  const user = endpoints(cx, cy, line.angleRad, half);
  const target = endpoints(cx, cy, round.targetAngleRad, half);
  const err = Math.round(score.detail.angleErrorDeg);

  return (
    <Svg width={size.width} height={size.height}>
      <SvgLine {...target} stroke={color} strokeWidth={theme.drawing.idealStrokeWidth} strokeDasharray="6 6" opacity={0.9} />
      <SvgLine {...user} stroke={theme.colors.accent} strokeWidth={theme.drawing.userStrokeWidth} strokeLinecap="round" />
      <SvgText x={cx} y={cy - 14} fill={theme.colors.ink} fontSize={16} fontWeight="bold" textAnchor="middle">
        {`${err}° off`}
      </SvgText>
    </Svg>
  );
}

function Tile({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <SvgLine x1={8} y1={30} x2={32} y2={14} stroke="#2E44FF" strokeWidth={3} strokeLinecap="round" />
      <SvgLine x1={8} y1={24} x2={32} y2={8} stroke="#17181C" strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

export const lineGame: GameDefinition<LineRound> = {
  id: 'line',
  title: 'Line',
  category: 'geometry',
  tagline: 'Match the angle in one stroke',
  difficulties: ['easy', 'medium', 'hard'],
  roundCount: 5,
  Tile,
  createRounds: createLineRounds,
  Prompt: ({ round }) => <PromptBanner text={round.prompt} />,
  Reference,
  score: scoreLine,
  Reveal,
};
