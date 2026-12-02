import React, { Component, useState, type ReactNode } from 'react';
import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import type { TableProps } from './TableView';
import { captureException } from '../../../shared/observability/telemetry';
import { Btn, Card, Label } from '../../../shared/ui/primitives';
import { Screen } from '../../../shared/ui/Screen';
import { lime } from '../../../shared/ui/theme';

export type { TableProps };

class BoardRendererBoundary extends Component<
  { children: ReactNode; onRetry: () => void; onLeave: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    captureException(error, { boundary: 'TableWebSkia' });
  }

  render() {
    if (this.state.failed) {
      return (
        <Screen title="Board unavailable" center onBack={this.props.onLeave}>
          <Card>
            <Label bold size={18}>
              Could not load the game board
            </Label>
            <Label size={14}>
              Your browser graphics context could not be initialized. Tap retry to load the board
              again.
            </Label>
            <Btn
              title="Retry"
              accent={lime}
              onPress={() => {
                this.setState({ failed: false });
                this.props.onRetry();
              }}
            />
            <Btn title="Back to Home" onPress={this.props.onLeave} />
          </Card>
        </Screen>
      );
    }
    return this.props.children;
  }
}

export function Table(props: TableProps) {
  const [attempt, setAttempt] = useState(0);
  return (
    <BoardRendererBoundary
      key={attempt}
      onRetry={() => setAttempt((count) => count + 1)}
      onLeave={props.onLeave}
    >
      <WithSkiaWeb<TableProps>
        opts={{ locateFile: (file: string) => `/${file}` }}
        getComponent={() => import('./TableView')}
        componentProps={props}
        fallback={
          <Screen title="Loading board" center onBack={props.onLeave}>
            <Card>
              <Label bold size={17}>
                Preparing game board…
              </Label>
              <Label size={13.5}>
                Loading graphics renderer for your match.
              </Label>
            </Card>
          </Screen>
        }
      />
    </BoardRendererBoundary>
  );
}
