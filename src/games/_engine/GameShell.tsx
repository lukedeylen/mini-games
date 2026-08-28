import React, { useState } from 'react';
import { ScrollView, useWindowDimensions } from 'react-native';
import { Box, Text } from '@/theme';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/primitives/Button';
import { Card } from '@/components/primitives/Card';
import { DrawingSurface } from '@/components/game/DrawingSurface';
import { RoundPips } from '@/components/game/RoundPips';
import { ScoreDial } from '@/components/feedback/ScoreDial';
import { MetricBars } from '@/components/feedback/MetricBars';
import { bandWord } from '@/components/feedback/bands';
import { ResultsView } from '@/components/game/ResultsView';
import { useGameSession } from './useGameSession';
import type { GameDefinition, BaseRound, DifficultyId } from './types';

interface Props<TRound extends BaseRound> {
  def: GameDefinition<TRound>;
  difficulty: DifficultyId;
  onExit: () => void;
}

/** Wrapper: `runId` keys the run so "Play again" fully resets the session. */
export function GameShell<TRound extends BaseRound>(props: Props<TRound>) {
  const [runId, setRunId] = useState(0);
  return <GameRun key={runId} {...props} onReplay={() => setRunId((n) => n + 1)} />;
}

function GameRun<TRound extends BaseRound>({
  def,
  difficulty,
  onExit,
  onReplay,
}: Props<TRound> & { onReplay: () => void }) {
  const { width, height } = useWindowDimensions();
  const size = Math.max(220, Math.min(width - 48, height * 0.46, 420));
  const session = useGameSession(def, difficulty, undefined);

  if (session.phase === 'done') {
    return (
      <Box flex={1}>
        <Header title={def.title} onClose={onExit} />
        <ResultsView
          title={def.title}
          gameId={def.id}
          difficulty={difficulty}
          results={session.results}
          total={session.total}
          onReplay={onReplay}
          onExit={onExit}
        />
      </Box>
    );
  }

  const isReveal = session.phase === 'reveal';
  const nextLabel = session.index < def.roundCount - 1 ? 'Next round' : 'See results';

  return (
    <Box flex={1}>
      <Header title={def.title} onClose={onExit} />
      <RoundPips total={def.roundCount} current={session.index} />

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <def.Prompt round={session.round} />

        <Box alignItems="center" marginVertical="md">
          <DrawingSurface
            key={`round-${session.index}`}
            size={size}
            capturing={session.phase === 'draw'}
            reference={<def.Reference round={session.round} size={{ width: size, height: size }} />}
            overlay={
              isReveal && session.lastStroke && session.lastScore ? (
                <def.Reveal
                  stroke={session.lastStroke}
                  round={session.round}
                  score={session.lastScore}
                  size={{ width: size, height: size }}
                />
              ) : undefined
            }
            onStrokeComplete={(stroke) => session.submit(stroke, { width: size, height: size })}
          />
        </Box>

        {!isReveal ? (
          <Text variant="label" color="inkMuted" style={{ textAlign: 'center' }}>
            Draw in one stroke
          </Text>
        ) : null}

        {isReveal && session.lastScore ? (
          <Card gap="md" alignItems="center">
            <ScoreDial
              score={session.lastScore.total}
              band={session.lastScore.band}
              resetKey={`round-${session.index}`}
            />
            <Text variant="title" color="ink">
              {bandWord(session.lastScore.total)}
            </Text>
            <MetricBars metrics={session.lastScore.metrics} resetKey={`round-${session.index}`} />
            <Box width="100%" marginTop="sm">
              <Button label={nextLabel} onPress={session.next} variant="primary" />
            </Box>
          </Card>
        ) : null}
      </ScrollView>
    </Box>
  );
}
