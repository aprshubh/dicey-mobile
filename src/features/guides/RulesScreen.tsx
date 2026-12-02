import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { SEO_ROUTE_LIST } from './guides';
import { Btn, Card, Label, PillBadge } from '../../shared/ui/primitives';
import { Choices } from '../../shared/ui/fields';
import { Screen } from '../../shared/ui/Screen';
import { row, useTheme } from '../../shared/ui/theme';
import { usePrefs } from '../settings/preferences';

const rules = {
  Ludo: [
    [
      'Enter on a six',
      'Roll a 6 to move a token out of its yard. Tap a highlighted token to move it.',
    ],
    [
      'Bonus rolls',
      'Roll again after a six, a capture or reaching home. Three consecutive sixes forfeit the third move.',
    ],
    ['Safe squares', 'Stars and colored starting squares protect tokens from capture.'],
    [
      'Finish',
      'Reach the center with an exact roll. Finish all four tokens in Classic or one in Quick. Both teammates must finish in 2v2.',
    ],
  ],
  Snakes: [
    [
      'Race to 100',
      'Move along the numbered path. A ladder carries you up. A snake takes you down.',
    ],
    ['Entry', 'Classic starts on any roll. Open on Six allows a 1 or a 6 to enter.'],
    [
      'Finish',
      'Roll exactly enough to land on 100. Sixes earn another turn. Three consecutive sixes forfeit the third.',
    ],
  ],
  FAQ: [
    [
      'How do friends join?',
      'Create an online room and share its six-character code. Friends on mobile or web can join the same table.',
    ],
    ['Can we play offline?', 'Vs. Computer and Pass & Play work on one phone with two to four players.'],
    ['Can we chat?', 'Open Chat in a waiting room or during an online match.'],
  ],
};

export default function Rules() {
  const t = useTheme();
  const game = usePrefs((s) => s.gameType),
    [tab, setTab] = useState<keyof typeof rules>(game === 'ludo' ? 'Ludo' : 'Snakes');

  return (
    <Screen title="Rules & Info" back={false} showFooterDice={false}>
      <Card>
        <Choices
          compact
          title="Guide"
          value={tab}
          values={['Ludo', 'Snakes', 'FAQ'] as const}
          onPick={setTab}
        />
      </Card>

      {rules[tab].map(([title, body], idx) => (
        <Card key={title}>
          <View style={[row, { justifyContent: 'space-between' }]}>
            <Label bold size={17.5} style={{ flex: 1 }}>
              {title}
            </Label>
            <PillBadge text={`0${idx + 1}`} />
          </View>
          <Label size={14.5} color={t.soft} style={{ lineHeight: 21 }}>
            {body}
          </Label>
        </Card>
      ))}

      <Card>
        <Label bold size={17.5}>
          More guides
        </Label>
        {SEO_ROUTE_LIST.map((g) => (
          <Btn
            key={g.path}
            title={g.navLabel}
            onPress={() =>
              router.push({ pathname: '/guide/[slug]', params: { slug: g.path.slice(1) } })
            }
          />
        ))}
      </Card>
    </Screen>
  );
}
