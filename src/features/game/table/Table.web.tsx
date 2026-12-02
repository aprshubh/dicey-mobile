import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import type { TableProps } from './TableView';
import { Label } from '../../../shared/ui/primitives';
import { Screen } from '../../../shared/ui/Screen';

export type { TableProps };

export function Table(props: TableProps) {
  return (
    <WithSkiaWeb<TableProps>
      opts={{ locateFile: (file: string) => `/${file}` }}
      getComponent={() => import('./TableView')}
      componentProps={props}
      fallback={
        <Screen title="Loading board">
          <Label>Loading game board…</Label>
        </Screen>
      }
    />
  );
}
