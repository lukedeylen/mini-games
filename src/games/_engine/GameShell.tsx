import React, { useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { Box, Text } from '@/theme';
import { Header } from '@/components/layout/Header';
import { DrawingSurface } from '@/components/game/DrawingSurface';
import { RoundPips } from '@/components/game/RoundPips';
import { ScoreDial } from '@/components/feedback/ScoreDial';
import { MetricBars } from '@/components/feedback/MetricBars';
import { RevealTray } from '@/components/feedback/RevealTray';
import { bandWord, bandColor } from '@/components/feedback/bands';
import { ResultsView } from '@/components/game/ResultsView';
import { DailyResultView } from './DailyResultView';
import { useAppTheme } from '@/theme';
import { useGameSession } from './useGameSession';
import type { GameDefinition, BaseRound, DifficultyId } from './types';
import type { GameMode } from '@/data/models';

interface Props<TRound extends BaseRound> {
  def: GameDefinition<TRound>;
  difficulty: DifficultyId;
  onExit: () => void;
  /** 'practice' (default) or the seeded one-attempt daily. */
  mode?: GameMode;
  /** Daily inputs — the day seed the round is built from and the 'YYYY-MM-DD' lock key. */
  seed?: number;
  dayKey?: string;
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
  mode = 'practice',
  seed,
  dayKey,
}: Props<TRound> & { onReplay: () => void }) {
  const theme = useAppTheme();
  const { width, height } = useWindowDimensions();
  const size = Math.max(200, Math.min(width - 48, height * 0.42, 400));
  const session = useGameSession(def, difficulty, { seed, mode, dayKey });
  const [peeking, setPeeking] = useState(false);

  const isDaily = mode === 'daily';
  const roundCount = session.rounds.length; // a daily is usually a single round

  // Give the tray enough height for its content so no metric bar clips. Grows with the
  // number of criteria (2 → compact, 3–4 → taller); the tray still scrolls as a fallback.
  const metricCount = session.lastScore?.metrics.length ?? 2;
  const trayHeight = Math.round(height * (metricCount >= 4 ? 0.7 : metricCount === 3 ? 0.64 : 0.56));

  const handleNext = () => {
    setPeeking(false);
    session.next();
  };

  if (session.phase === 'done') {
    // A finished daily shows its one-and-done view (with Share); practice shows the results recap.
    if (isDaily && session.lastResult) {
      return (
        <Box flex={1}>
          <Header title={def.title} onClose={onExit} />
          <DailyResultView def={def} result={session.lastResult} onExit={onExit} />
        </Box>
      );
    }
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
  const nextLabel = session.index < roundCount - 1 ? 'Next round' : isDaily ? 'See result' : 'See results';
  const score = session.lastScore;

  return (
    <Box flex={1}>
      <Header title={isDaily ? `${def.title} · Daily` : def.title} onClose={onExit} />
      {roundCount > 1 ? <RoundPips total={roundCount} current={session.index} /> : null}

      {/* Content area — relative so the reveal tray can anchor to its bottom */}
      <Box flex={1}>
        <Box paddingTop="sm" alignItems="center">
          <def.Prompt round={session.round} />
        </Box>

        <Box alignItems="center" marginTop="md">
          <Box>
            <DrawingSurface
              key={`round-${session.index}`}
              size={size}
              capturing={session.phase === 'draw'}
              mode={def.input}
              reference={<def.Reference round={session.round} size={{ width: size, height: size }} />}
              overlay={
                isReveal && session.lastStroke && score ? (
                  <def.Reveal stroke={session.lastStroke} round={session.round} score={score} size={{ width: size, height: size }} />
                ) : undefined
              }
              onStrokeComplete={(stroke) => session.submit(stroke, { width: size, height: size })}
            />

            {/* Score chip shown on the drawing while peeking (tray lowered) */}
            {isReveal && peeking && score ? (
              <Box
                style={{ position: 'absolute', top: 8, right: 8 }}
                backgroundColor="surface"
                borderRadius="pill"
                paddingHorizontal="md"
                paddingVertical="xs"
                borderWidth={2}
                borderColor="hairline"
              >
                <Text style={{ fontFamily: theme.fonts.display, fontSize: 20, color: bandColor(score.band, theme.colors) }}>
                  {score.total}
                </Text>
              </Box>
            ) : null}
          </Box>

          {!isReveal ? (
            session.invalidHint ? (
              <Text
                variant="label"
                style={{ textAlign: 'center', marginTop: theme.spacing.md, color: theme.colors.off }}
              >
                {session.invalidHint}
              </Text>
            ) : (
              <Text variant="label" color="inkMuted" style={{ textAlign: 'center', marginTop: theme.spacing.md }}>
                {def.input === 'tap' ? 'Tap the spot' : 'Draw in one stroke'}
              </Text>
            )
          ) : null}
        </Box>

        {isReveal && score ? (
          <RevealTray
            peeking={peeking}
            onTogglePeek={() => setPeeking((p) => !p)}
            onNext={handleNext}
            nextLabel={nextLabel}
            height={trayHeight}
          >
            <ScoreDial score={score.total} band={score.band} size={140} resetKey={`round-${session.index}`} />
            <Text variant="title" color="ink" style={{ marginTop: theme.spacing.xs, marginBottom: theme.spacing.sm }}>
              {bandWord(score.total)}
            </Text>
            <MetricBars metrics={score.metrics} resetKey={`round-${session.index}`} />
          </RevealTray>
        ) : null}
      </Box>
    </Box>
  );
}
