import React from 'react';
import { ScrollView } from 'react-native';
import { Box, Text } from '@/theme';
import { Button } from '@/components/primitives/Button';
import { Card } from '@/components/primitives/Card';
import { Chip } from '@/components/primitives/Chip';
import { AdSlot } from '@/components/ads/AdSlot';
import { ScoreDial } from '@/components/feedback/ScoreDial';
import { bandWord } from '@/components/feedback/bands';
import { bandFor } from '@/games/_engine/scoring';
import type { RoundResult } from '@/data/models';
import type { DifficultyId } from '@/games/_engine/types';
import { useHistoryStore, selectBest } from '@/state/historyStore';

interface Props {
  title: string;
  gameId: string;
  difficulty: DifficultyId;
  results: RoundResult[];
  total: number;
  onReplay: () => void;
  onExit: () => void;
}

export function ResultsView({ title, gameId, difficulty, results, total, onReplay, onExit }: Props) {
  const best = useHistoryStore(selectBest(gameId, difficulty));

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
      <Box alignItems="center" gap="xs" paddingTop="lg">
        <Text variant="label" color="inkMuted">
          {title} · {difficulty}
        </Text>
        <ScoreDial score={total} band={bandFor(total)} size={180} resetKey={`results-${total}`} />
        <Text variant="h2" color="ink">
          {bandWord(total)}
        </Text>
        {best ? <Chip label={`Best: ${best.total}`} tone="accent" /> : null}
      </Box>

      <Card marginTop="lg" gap="sm">
        {results.map((r) => (
          <Box key={r.index} flexDirection="row" justifyContent="space-between" alignItems="center">
            <Text variant="body" color="inkMuted">
              Round {r.index + 1}
            </Text>
            <Text variant="body" color="ink">
              {r.score.total}
            </Text>
          </Box>
        ))}
      </Card>

      <Box marginTop="lg">
        <AdSlot placement="results-banner" />
      </Box>

      <Box gap="sm" marginTop="lg">
        <Button label="Play again" onPress={onReplay} variant="primary" />
        <Button label="Back to menu" onPress={onExit} variant="ghost" />
      </Box>
    </ScrollView>
  );
}
