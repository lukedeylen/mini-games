import React from 'react';
import { ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Box, Text } from '@/theme';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/primitives/Card';
import { Chip } from '@/components/primitives/Chip';
import { AdSlot } from '@/components/ads/AdSlot';
import { games } from '@/games/registry';
import { useHistoryStore } from '@/state/historyStore';
import type { GameDefinition } from '@/games/_engine/types';

function GameCard({ def }: { def: GameDefinition<any> }) {
  const router = useRouter();
  // "Best" reflects practice runs only — a daily score never counts as your practice best.
  const best = useHistoryStore((s) => {
    const mine = s.results.filter((r) => r.gameId === def.id && r.mode === 'practice');
    return mine.length ? Math.max(...mine.map((r) => r.total)) : null;
  });
  return (
    <Pressable onPress={() => router.push(`/play/${def.id}`)} accessibilityRole="button">
      <Card flexDirection="row" alignItems="center" gap="md">
        <Box width={56} height={56} borderRadius="md" backgroundColor="canvas" alignItems="center" justifyContent="center">
          <def.Tile size={40} />
        </Box>
        <Box flex={1} gap="xs">
          <Box flexDirection="row" alignItems="center" gap="sm">
            <Text variant="title" color="ink">
              {def.title}
            </Text>
            {def.daily ? <Chip label="Daily" tone="accent" /> : null}
          </Box>
          <Text variant="label" color="inkMuted">
            {def.tagline}
          </Text>
        </Box>
        {best !== null ? <Chip label={`Best ${best}`} tone="accent" /> : <Chip label="New" />}
      </Card>
    </Pressable>
  );
}

export default function MenuScreen() {
  // Games with a daily surface at the top (docs/06) — a stable partition, original order within.
  const ordered = [...games.filter((g) => g.daily), ...games.filter((g) => !g.daily)];
  return (
    <Screen>
      <Box paddingTop="md" paddingBottom="sm">
        <Text variant="h1" color="ink">
          Mini Games
        </Text>
      </Box>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
        <Box paddingVertical="sm">
          <Text variant="label" color="inkMuted">
            GEOMETRY
          </Text>
        </Box>
        <Box gap="md">
          {ordered.map((def) => (
            <GameCard key={def.id} def={def} />
          ))}
        </Box>
        <Box marginTop="lg">
          <AdSlot placement="menu-inline" />
        </Box>
      </ScrollView>
    </Screen>
  );
}
