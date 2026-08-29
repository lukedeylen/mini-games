import React, { useState } from 'react';
import { Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Box, Text } from '@/theme';
import { Screen } from '@/components/layout/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/primitives/Button';
import { Card } from '@/components/primitives/Card';
import { AdSlot } from '@/components/ads/AdSlot';
import { getGame } from '@/games/registry';
import { GameShell } from '@/games/_engine/GameShell';
import type { DifficultyId } from '@/games/_engine/types';

const LABEL: Record<DifficultyId, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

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
  const [started, setStarted] = useState(false);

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

  if (started) {
    return (
      <Screen>
        <GameShell def={def} difficulty={difficulty} onExit={goBack} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Header title={def.title} onBack={goBack} />
      <Box flex={1} gap="lg" paddingTop="sm">
        <Box alignItems="center" gap="md" paddingVertical="lg">
          <Box width={96} height={96} borderRadius="lg" backgroundColor="surface" borderWidth={1} borderColor="hairline" alignItems="center" justifyContent="center">
            <def.Tile size={64} />
          </Box>
          <Text variant="body" color="inkMuted" style={{ textAlign: 'center' }}>
            {def.tagline}. {def.roundCount} rounds, {def.input === 'tap' ? 'one tap each' : 'one stroke each'}.
          </Text>
        </Box>

        <Box gap="sm">
          <Text variant="label" color="inkMuted">
            DIFFICULTY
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
        </Box>

        <Card gap="xs">
          <Text variant="label" color="ink">
            How to play
          </Text>
          <Text variant="body" color="inkMuted">
            {def.input === 'tap'
              ? 'Tap where you think the centre is. The moment you lift, the round is scored — and we’ll show you exactly how close you got.'
              : 'Draw in a single motion with one finger. When you lift, the round is scored — and we’ll show you exactly how close you got.'}
          </Text>
        </Card>

        <AdSlot placement="howto-footer" />

        <Box flex={1} justifyContent="flex-end" paddingBottom="lg">
          <Button label="Start" onPress={() => setStarted(true)} variant="primary" />
        </Box>
      </Box>
    </Screen>
  );
}
