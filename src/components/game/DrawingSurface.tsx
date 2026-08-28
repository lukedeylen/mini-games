import React, { useRef, useState } from 'react';
import { View, type GestureResponderEvent } from 'react-native';
import Svg, { Line as SvgLine, Polyline } from 'react-native-svg';
import { Box, useAppTheme } from '@/theme';
import type { Point, Stroke } from '@/lib/stroke';

interface Props {
  size: number;
  /** The reference line/shape drawn behind the player's stroke. */
  reference?: React.ReactNode;
  /** The reveal overlay drawn on top; when present, capturing is disabled. */
  overlay?: React.ReactNode;
  /** Whether the surface should accept a stroke right now. */
  capturing: boolean;
  onStrokeComplete: (stroke: Stroke) => void;
}

/**
 * The one-finger drawing surface. Captures exactly one stroke via RN's touch responder
 * (portable to web + native with no extra deps), renders the live stroke as SVG, and
 * ends the round when the finger lifts. This is the deliberate swap-point: richer
 * rendering (Skia) or gesture-handler can replace the internals without touching game
 * logic, which never imports from here (see docs/02 + docs/04).
 */
export function DrawingSurface({ size, reference, overlay, capturing, onStrokeComplete }: Props) {
  const theme = useAppTheme();
  const [points, setPoints] = useState<Point[]>([]);
  const pointsRef = useRef<Point[]>([]);
  const startT = useRef(0);
  const active = capturing && !overlay;

  const addPoint = (e: GestureResponderEvent) => {
    const { locationX, locationY } = e.nativeEvent;
    const x = Math.max(0, Math.min(size, locationX));
    const y = Math.max(0, Math.min(size, locationY));
    pointsRef.current = [...pointsRef.current, { x, y, t: Date.now() - startT.current }];
    setPoints(pointsRef.current);
  };

  const grid = theme.colors.hairline;
  const gridLines = [0.25, 0.5, 0.75];

  return (
    <Box
      width={size}
      height={size}
      borderRadius="lg"
      backgroundColor="surface"
      borderWidth={1}
      borderColor="hairline"
      overflow="hidden"
    >
      {/* Faint background grid */}
      <View pointerEvents="none" style={{ position: 'absolute', width: size, height: size }}>
        <Svg width={size} height={size}>
          {gridLines.map((g) => (
            <SvgLine key={`h${g}`} x1={0} y1={size * g} x2={size} y2={size * g} stroke={grid} strokeWidth={1} opacity={0.5} />
          ))}
          {gridLines.map((g) => (
            <SvgLine key={`v${g}`} x1={size * g} y1={0} x2={size * g} y2={size} stroke={grid} strokeWidth={1} opacity={0.5} />
          ))}
        </Svg>
      </View>

      {/* Reference (behind the stroke) */}
      {reference ? (
        <View pointerEvents="none" style={{ position: 'absolute', width: size, height: size }}>
          {reference}
        </View>
      ) : null}

      {/* Live player stroke */}
      {points.length > 1 ? (
        <View pointerEvents="none" style={{ position: 'absolute', width: size, height: size }}>
          <Svg width={size} height={size}>
            <Polyline
              points={points.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke={theme.colors.accent}
              strokeWidth={theme.drawing.userStrokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </View>
      ) : null}

      {/* Reveal overlay (on top) */}
      {overlay ? (
        <View pointerEvents="none" style={{ position: 'absolute', width: size, height: size }}>
          {overlay}
        </View>
      ) : null}

      {/* Touch capture layer */}
      <View
        style={{ position: 'absolute', width: size, height: size }}
        onStartShouldSetResponder={() => active}
        onMoveShouldSetResponder={() => active}
        onResponderGrant={(e) => {
          if (!active) return;
          startT.current = Date.now();
          pointsRef.current = [{ x: e.nativeEvent.locationX, y: e.nativeEvent.locationY, t: 0 }];
          setPoints(pointsRef.current);
        }}
        onResponderMove={(e) => active && addPoint(e)}
        onResponderRelease={() => {
          if (!active) return;
          const pts = pointsRef.current;
          if (pts.length >= 2) onStrokeComplete({ points: pts });
        }}
      />
    </Box>
  );
}
