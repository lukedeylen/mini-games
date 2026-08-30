import React, { useState } from 'react';
import { Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Box, Text } from '@/theme';
import { Screen } from '@/components/layout/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/primitives/Button';
import { Card } from '@/components/primitives/Card';
import { Chip } from '@/components/primitives/Chip';
import { AdSlot } from '@/components/ads/AdSlot';
import { getGame } from '@/games/registry';
import { GameShell } from '@/games/_engine/GameShell';
import { DailyResultView } from '@/games/_engine/DailyResultView';
import type { DifficultyId } from '@/games/_engine/types';
import { useHistoryStore, selectDaily } from '@/state/historyStore';
import { currentDayKey, currentDaySeed } from '@/lib/daily/schedule';
import { computeStreak } from '@/lib/daily/streak';

const LABEL: Record<DifficultyId, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

type Launch = { mode: 'practice'; difficulty: DifficultyId } | { mode: 'daily' } | null;

export default function PlayScreen() {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const router = useRouter();
  // Go back if there's history, otherwise return to the menu. After a dev hot-reload the app
  // boots straight onto this URL with an empty stack, so a bare router.back() has nowhere to
  // go ("GO_BACK was not handled"); falling back to the home route keeps back/close working.
  const goBack = React.useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);

  const def = getGame(String(gameId));
  const [difficulty, setDifficulty] = useState<DifficultyId>('easy');
  const [launch, setLaunch] = useState<Launch>(null);

  const today = currentDayKey();
  const results = useHistoryStore((s) => s.results);
  const storedDaily = useHistoryStore(selectDaily(String(gameId), today));
  const streak = computeStreak(results, today, String(gameId));

  if (!def) {
    return (
      <Screen>
        <Header title="Not found" onBack={goBack} />
        <Text variant="body" color="inkMuted">
          That game doesn’t exist.
        </Text>
      </Screen>
    );
  }

  // --- Launched into play ---
  if (launch?.mode === 'daily') {
    // Already played today → the locked, read-only view; otherwise the one-attempt run.
    if (storedDaily) {
      return (
        <Screen>
          <Header title={`${def.title} · Daily`} onBack={() => setLaunch(null)} />
          <DailyResultView def={def} result={storedDaily} onExit={goBack} />
        </Screen>
      );
    }
    return (
      <Screen>
        <GameShell
          def={def}
          difficulty={def.daily?.difficulty ?? 'medium'}
          mode="daily"
          seed={currentDaySeed()}
          dayKey={today}
          onExit={goBack}
        />
      </Screen>
    );
  }

  if (launch?.mode === 'practice') {
    return (
      <Screen>
        <GameShell def={def} difficulty={launch.difficulty} onExit={goBack} />
      </Screen>
    );
  }

  // --- Pre-launch: choose Daily or a practice difficulty ---
  return (
    <Screen>
      <Header title={def.title} onBack={goBack} />
      <Box flex={1} gap="lg" paddingTop="sm">
        <Box alignItems="center" gap="md" paddingVertical="md">
          <Box width={96} height={96} borderRadius="lg" backgroundColor="surface" borderWidth={1} borderColor="hairline" alignItems="center" justifyContent="center">
            <def.Tile size={64} />
          </Box>
          <Text variant="body" color="inkMuted" style={{ textAlign: 'center' }}>
            {def.tagline}.
          </Text>
        </Box>

        {def.daily ? (
          <Card gap="sm">
            <Box flexDirection="row" alignItems="center" justifyContent="space-between">
              <Text variant="label" color="ink">
                DAILY CHALLENGE
              </Text>
              {streak.current > 0 ? <Chip label={`🔥 ${streak.current} day${streak.current > 1 ? 's' : ''}`} tone="accent" /> : null}
            </Box>
            <Text variant="body" color="inkMuted">
              {storedDaily
                ? 'You’ve played today’s challenge — see your cut and score.'
                : 'One surprise shape, one cut. Same for everyone today. You get one go.'}
            </Text>
            <Button
              label={storedDaily ? `Today — done · ${storedDaily.total}` : 'Play today’s challenge'}
              onPress={() => setLaunch({ mode: 'daily' })}
              variant={storedDaily ? 'subtle' : 'primary'}
            />
          </Card>
        ) : null}

        <Box gap="sm">
          <Text variant="label" color="inkMuted">
            PRACTICE
          </Text>
          <Box flexDirection="row" gap="sm">
            {def.difficulties.map((d) => {
              const selected = d === difficulty;
              return (
                <Pressable key={d} onPress={() => setDifficulty(d)} style={{ flex: 1 }} accessibilityRole="button">
                  <Box
                    paddingVertical="md"
                    borderRadius="md"
                    alignItems="center"
                    backgroundColor={selected ? 'accent' : 'surface'}
                    borderWidth={1}
                    borderColor={selected ? 'accent' : 'hairline'}
                  >
                    <Text variant="label" color={selected ? 'onAccent' : 'ink'}>
                      {LABEL[d]}
                    </Text>
                  </Box>
                </Pressable>
              );
            })}
          </Box>
          <Text variant="caption" color="inkMuted">
            {def.roundCount} rounds, {def.input === 'tap' ? 'one tap each' : 'one stroke each'}.
          </Text>
        </Box>

        <AdSlot placement="howto-footer" />

        <Box flex={1} justifyContent="flex-end" paddingBottom="lg">
          <Button label="Start practice" onPress={() => setLaunch({ mode: 'practice', difficulty })} variant="primary" />
        </Box>
      </Box>
    </Screen>
  );
}
