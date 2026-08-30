import React from 'react';
import { ScrollView, useWindowDimensions } from 'react-native';
import { Box, Text, useAppTheme } from '@/theme';
import { Button } from '@/components/primitives/Button';
import { Chip } from '@/components/primitives/Chip';
import { DrawingSurface } from '@/components/game/DrawingSurface';
import { ScoreDial } from '@/components/feedback/ScoreDial';
import { bandWord } from '@/components/feedback/bands';
import { ShareSheet } from '@/components/share/ShareSheet';
import { buildSharePayload } from '@/lib/share/targets';
import type { GameResult } from '@/data/models';
import type { GameDefinition, BaseRound } from './types';

interface Props<TRound extends BaseRound> {
  def: GameDefinition<TRound>;
  /** The completed daily record — from this run, or a locked prior attempt. */
  result: GameResult;
  onExit: () => void;
}

const noop = () => {};

/**
 * The daily's one-and-done screen, shared by two paths (docs/06 §6): the moment you finish
 * today's daily, and reopening a daily you've already played (locked, read-only). Both just
 * re-render the game's own Reference + Reveal from the stored stroke — no re-scoring, no redraw.
 */
export function DailyResultView<TRound extends BaseRound>({ def, result, onExit }: Props<TRound>) {
  const theme = useAppTheme();
  const { width, height } = useWindowDimensions();
  const size = Math.max(200, Math.min(width - 48, height * 0.42, 400));
  const sz = { width: size, height: size };

  const round0 = result.rounds[0];
  const round = round0.spec as TRound;
  const { stroke, score } = round0;
  const subject = (round0.spec as { shape?: { name?: string } })?.shape?.name;
  const payload = buildSharePayload(result, def.title);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32, alignItems: 'center' }} showsVerticalScrollIndicator={false}>
      <Box alignItems="center" gap="xs" paddingTop="md">
        <Text variant="label" color="inkMuted">
          DAILY · {result.dayKey}
        </Text>
        {subject && subject !== 'Mystery shape' ? <Chip label={subject} tone="accent" /> : null}
      </Box>

      <Box alignItems="center" marginTop="md">
        <DrawingSurface
          size={size}
          capturing={false}
          reference={<def.Reference round={round} size={sz} />}
          overlay={<def.Reveal stroke={stroke} round={round} score={score} size={sz} />}
          onStrokeComplete={noop}
        />
      </Box>

      <Box alignItems="center" marginTop="md" gap="xs">
        <ScoreDial score={score.total} band={score.band} size={150} resetKey={`daily-${result.id}`} />
        <Text variant="title" color="ink">
          {bandWord(score.total)}
        </Text>
      </Box>

      <Box marginTop="lg" width="100%" alignItems="center">
        <ShareSheet payload={payload} />
      </Box>

      <Box gap="sm" marginTop="lg" width="100%">
        <Text variant="caption" color="inkMuted" style={{ textAlign: 'center' }}>
          You’ve played today’s challenge. Come back tomorrow for a new shape.
        </Text>
        <Button label="Back to menu" onPress={onExit} variant="primary" />
      </Box>
    </ScrollView>
  );
}
