import React, { useRef, useState } from 'react';
import { View, type GestureResponderEvent } from 'react-native';
import Svg, { Polyline, Circle as SvgCircle } from 'react-native-svg';
import { Box, useAppTheme } from '@/theme';
import type { InputMode } from '@/games/_engine/types';
import type { Point, Stroke } from '@/lib/stroke';

interface Props {
  size: number;
  /** The reference line/shape drawn behind the player's stroke. */
  reference?: React.ReactNode;
  /** The reveal overlay drawn on top; when present, capturing is disabled. */
  overlay?: React.ReactNode;
  /** Whether the surface should accept input right now. */
  capturing: boolean;
  /** 'stroke' needs a drag (≥2 points); 'tap' completes on a single tap. Defaults to stroke. */
  mode?: InputMode;
  onStrokeComplete: (stroke: Stroke) => void;
}

/**
 * The one-finger drawing surface. Captures exactly one stroke via RN's touch responder
 * (portable to web + native with no extra deps), renders the live stroke as SVG, and
 * ends the round when the finger lifts. This is the deliberate swap-point: richer
 * rendering (Skia) or gesture-handler can replace the internals without touching game
 * logic, which never imports from here (see docs/02 + docs/04).
 */
export function DrawingSurface({ size, reference, overlay, capturing, mode = 'stroke', onStrokeComplete }: Props) {
  const theme = useAppTheme();
  const [points, setPoints] = useState<Point[]>([]);
  const startT = useRef(0);
  // Ref mirror of the live stroke so onResponderRelease can hand the final points to the
  // parent WITHOUT calling parent setState from inside a setPoints updater (which React
  // forbids — "cannot update a component while rendering a different component").
  const pointsRef = useRef<Point[]>([]);
  const active = capturing && !overlay;
  const minPoints = mode === 'tap' ? 1 : 2;

  const addPoint = (e: GestureResponderEvent) => {
    const { locationX, locationY } = e.nativeEvent;
    const x = Math.max(0, Math.min(size, locationX));
    const y = Math.max(0, Math.min(size, locationY));
    const next = [...pointsRef.current, { x, y, t: Date.now() - startT.current }];
    pointsRef.current = next;
    setPoints(next);
  };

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

      {/* Tap marker: a single tap has no line to draw, so show a dot where the finger landed. */}
      {mode === 'tap' && points.length === 1 ? (
        <View pointerEvents="none" style={{ position: 'absolute', width: size, height: size }}>
          <Svg width={size} height={size}>
            <SvgCircle cx={points[0].x} cy={points[0].y} r={6} fill={theme.colors.accent} />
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
          const start = [{ x: e.nativeEvent.locationX, y: e.nativeEvent.locationY, t: 0 }];
          pointsRef.current = start;
          setPoints(start);
        }}
        onResponderMove={(e) => active && addPoint(e)}
        onResponderRelease={() => {
          if (!active) return;
          // Read from the ref and notify the parent directly in the event handler — never
          // from inside a state updater.
          const pts = pointsRef.current;
          if (pts.length >= minPoints) onStrokeComplete({ points: pts });
        }}
      />
    </Box>
  );
}
