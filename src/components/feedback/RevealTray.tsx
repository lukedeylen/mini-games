import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, ScrollView } from 'react-native';
import { Box, Text, useAppTheme } from '@/theme';
import { Button } from '@/components/primitives/Button';
import { useReducedMotion } from './useReducedMotion';

const HANDLE = 60; // px of the tray visible when peeking (grab bar + toggle)
const BEAT_MS = 550; // pause so the on-canvas overlay reads before the tray rises

interface Props {
  peeking: boolean;
  onTogglePeek: () => void;
  onNext: () => void;
  nextLabel: string;
  height: number;
  children: React.ReactNode;
}

/**
 * The reveal tray: a bottom sheet that rises after a short beat (so the drawing's overlay
 * reads first), holds the animated score, and pins the primary button in the thumb zone —
 * no scrolling to reach it. "See my drawing" lowers it to a peek so the full drawing shows.
 */
export function RevealTray({ peeking, onTogglePeek, onNext, nextLabel, height, children }: Props) {
  const theme = useAppTheme();
  const reduced = useReducedMotion();
  const ty = useRef(new Animated.Value(height)).current; // start fully hidden below
  const firstRun = useRef(true);
  const openY = 0;
  const peekY = height - HANDLE;

  useEffect(() => {
    const target = peeking ? peekY : openY;
    if (reduced) {
      ty.setValue(target);
      firstRun.current = false;
      return;
    }
    const delay = firstRun.current ? BEAT_MS : 0;
    firstRun.current = false;
    const t = setTimeout(() => {
      Animated.spring(ty, {
        toValue: target,
        useNativeDriver: false, // reliable on web; a sheet slide is cheap on the JS thread
        damping: 18,
        stiffness: 150,
        mass: 1,
      }).start();
    }, delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peeking, reduced]);

  return (
    <Animated.View
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height, transform: [{ translateY: ty }] }}
    >
      <Box
        flex={1}
        backgroundColor="surface"
        borderTopLeftRadius="lg"
        borderTopRightRadius="lg"
        borderWidth={1}
        borderColor="hairline"
        paddingHorizontal="lg"
        style={{
          shadowColor: '#000',
          shadowOpacity: 0.1,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: -6 },
          elevation: 8,
        }}
      >
        {/* Handle: grab bar + peek toggle (this row stays visible when peeking) */}
        <Box height={HANDLE} alignItems="center" justifyContent="center" gap="xs">
          <Box width={40} height={5} borderRadius="pill" backgroundColor="hairline" />
          <Pressable onPress={onTogglePeek} accessibilityRole="button">
            <Text variant="label" color="accent">
              {peeking ? 'Show score' : 'See my drawing'}
            </Text>
          </Pressable>
        </Box>

        {/* Score content (scrolls if a small screen can't fit it; button stays pinned) */}
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center', paddingVertical: theme.spacing.sm }}>
          {children}
        </ScrollView>

        <Box paddingVertical="md">
          <Button label={nextLabel} onPress={onNext} variant="primary" />
        </Box>
      </Box>
    </Animated.View>
  );
}
