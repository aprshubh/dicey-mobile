import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { SEO_ROUTE_LIST, type SeoPlayAction } from './guides';
import { Btn, Card, Label } from '../../shared/ui/primitives';
import { Screen } from '../../shared/ui/Screen';
import { lime } from '../../shared/ui/theme';
import { OfflineSetup } from '../offline/OfflineSetup';
import { usePrefs } from '../settings/preferences';
import type { OfflineMode } from '../../shared/domain/types';
export default function Guide() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const page = SEO_ROUTE_LIST.find((p) => p.path === '/' + slug),
    [mode, setMode] = useState<OfflineMode | null>(null);
  if (!page)
    return (
      <Screen title="Guide">
        <Label>Guide unavailable.</Label>
      </Screen>
    );
  function play(action: SeoPlayAction) {
    usePrefs.setState({ gameType: page!.gameType });
    if (action === 'online') router.push('/lobby');
    else setMode(action);
  }
  return (
    <Screen title={page.navLabel}>
      <Label bold size={29}>
        {page.h1}
      </Label>
      <Label>{page.lead}</Label>
      <Btn
        accent={lime}
        title={page.primaryCta.label}
        onPress={() => play(page.primaryCta.action)}
      />
      <Btn title={page.secondaryCta.label} onPress={() => play(page.secondaryCta.action)} />
      {page.highlights.map((h) => (
        <Card key={h.title}>
          <Label bold>{h.title}</Label>
          <Label>{h.body}</Label>
        </Card>
      ))}
      {page.sections.map((s) => (
        <Card key={s.heading}>
          <Label bold size={20}>
            {s.heading}
          </Label>
          {s.paragraphs.map((p) => (
            <Label key={p}>{p}</Label>
          ))}
          {s.bullets?.map((b) => (
            <Label key={b}>• {b}</Label>
          ))}
        </Card>
      ))}
      {page.faqs.map((f) => (
        <Card key={f.question}>
          <Label bold>{f.question}</Label>
          <Label>{f.answer}</Label>
        </Card>
      ))}
      {mode && <OfflineSetup mode={mode} onClose={() => setMode(null)} />}
    </Screen>
  );
}
