import React, { memo } from 'react';
import {
  Canvas,
  Circle,
  Group,
  Line,
  LinearGradient,
  Oval,
  Path,
  Rect,
  RoundedRect,
  vec,
} from '@shopify/react-native-skia';

export type VectorIconName =
  | 'settings'
  | 'globe'
  | 'offline'
  | 'sparkle'
  | 'gamepad'
  | 'bolt'
  | 'plus'
  | 'qr'
  | 'home'
  | 'friends'
  | 'book'
  | 'user'
  | 'chevron'
  | 'back'
  | 'close'
  | 'play'
  | 'chat'
  | 'bell'
  | 'copy'
  | 'share'
  | 'refresh'
  | 'volume'
  | 'volumeOff'
  | 'mic'
  | 'micOff'
  | 'haptics'
  | 'dice';

/**
 * Reusable Skia vector icons used across the entire app — zero PNGs.
 */
export const VectorIcon = memo(function VectorIcon({
  name,
  size = 20,
  color = '#141816',
}: {
  name: VectorIconName;
  size?: number;
  color?: string;
}) {
  const s = size / 24;
  return (
    <Canvas style={{ width: size, height: size }}>
      <Group transform={[{ scale: s }]}>
        {name === 'copy' && (
          <Path path="M 8 16 H 5 A 2 2 0 0 1 3 14 V 5 A 2 2 0 0 1 5 3 H 14 A 2 2 0 0 1 16 5 V 8 M 10 8 H 19 A 2 2 0 0 1 21 10 V 19 A 2 2 0 0 1 19 21 H 10 A 2 2 0 0 1 8 19 V 10 A 2 2 0 0 1 10 8 Z"
            style="stroke" strokeWidth={1.8} strokeJoin="round" color={color} />
        )}
        {name === 'share' && (
          <Path path="M 12 15 V 3 M 8 7 L 12 3 L 16 7 M 7 10 H 6 A 2 2 0 0 0 4 12 V 19 A 2 2 0 0 0 6 21 H 18 A 2 2 0 0 0 20 19 V 12 A 2 2 0 0 0 18 10 H 17"
            style="stroke" strokeWidth={1.8} strokeJoin="round" strokeCap="round" color={color} />
        )}
        {name === 'refresh' && (
          <Path path="M 20 4 V 9 H 15 M 20 9 A 8 8 0 1 0 20 15"
            style="stroke" strokeWidth={1.8} strokeJoin="round" strokeCap="round" color={color} />
        )}
        {name === 'bell' && (
          <Path
            path="M 10 20 Q 12 22 14 20 M 5 17 H 19 L 17.5 15 V 10 A 5.5 5.5 0 0 0 6.5 10 V 15 Z"
            style="stroke" strokeWidth={1.8} strokeJoin="round" strokeCap="round" color={color}
          />
        )}
        {name === 'settings' && (
          <Group>
            <Path
              path="M 12 8.5 A 3.5 3.5 0 1 0 12 15.5 A 3.5 3.5 0 1 0 12 8.5 Z"
              style="stroke"
              strokeWidth={1.9}
              color={color}
            />
            <Path
              path="M 19.4 15 A 1.65 1.65 0 0 0 19.73 16.82 L 19.79 16.88 A 2 2 0 1 1 16.96 19.71 L 16.9 19.65 A 1.65 1.65 0 0 0 15.08 19.32 A 1.65 1.65 0 0 0 14.08 20.83 L 14.08 21 A 2 2 0 1 1 10.08 21 L 10.08 20.91 A 1.65 1.65 0 0 0 9 19.4 A 1.65 1.65 0 0 0 7.18 19.73 L 7.12 19.79 A 2 2 0 1 1 4.29 16.96 L 4.35 16.9 A 1.65 1.65 0 0 0 4.68 15.08 A 1.65 1.65 0 0 0 3.17 14.08 L 3 14.08 A 2 2 0 1 1 3 10.08 L 3.09 10.08 A 1.65 1.65 0 0 0 4.6 9 A 1.65 1.65 0 0 0 4.27 7.18 L 4.21 7.12 A 2 2 0 1 1 7.04 4.29 L 7.1 4.35 A 1.65 1.65 0 0 0 8.92 4.68 A 1.65 1.65 0 0 0 9.92 3.17 L 9.92 3 A 2 2 0 1 1 13.92 3 L 13.92 3.09 A 1.65 1.65 0 0 0 15 4.6 A 1.65 1.65 0 0 0 16.82 4.27 L 16.88 4.21 A 2 2 0 1 1 19.71 7.04 L 19.65 7.1 A 1.65 1.65 0 0 0 19.32 8.92 A 1.65 1.65 0 0 0 20.83 9.92 L 21 9.92 A 2 2 0 1 1 21 13.92 L 20.91 13.92 A 1.65 1.65 0 0 0 19.4 15 Z"
              style="stroke"
              strokeWidth={1.75}
              strokeJoin="round"
              color={color}
            />
          </Group>
        )}

        {name === 'globe' && (
          <Group>
            <Circle cx={12} cy={12} r={8.5} style="stroke" strokeWidth={1.7} color={color} />
            <Oval x={8} y={3.5} width={8} height={17} style="stroke" strokeWidth={1.5} color={color} />
            <Line p1={vec(3.8, 12)} p2={vec(20.2, 12)} color={color} strokeWidth={1.5} />
            <Line p1={vec(5.2, 8)} p2={vec(18.8, 8)} color={color} strokeWidth={1.3} />
            <Line p1={vec(5.2, 16)} p2={vec(18.8, 16)} color={color} strokeWidth={1.3} />
          </Group>
        )}

        {name === 'offline' && (
          <Group>
            <Path
              path="M 4 9.5 C 8.5 5.5, 15.5 5.5, 20 9.5"
              style="stroke"
              strokeWidth={1.8}
              strokeCap="round"
              color={color}
            />
            <Path
              path="M 7 13 C 9.8 10.5, 14.2 10.5, 17 13"
              style="stroke"
              strokeWidth={1.8}
              strokeCap="round"
              color={color}
            />
            <Circle cx={12} cy={16.8} r={1.6} color={color} />
            <Line p1={vec(4.5, 4.5)} p2={vec(19.5, 19.5)} color={color} strokeWidth={1.8} strokeCap="round" />
          </Group>
        )}

        {name === 'sparkle' && (
          <Path
            path="M 12 3 Q 12.6 11.4 21 12 Q 12.6 12.6 12 21 Q 11.4 12.6 3 12 Q 11.4 11.4 12 3 Z"
            style="stroke"
            strokeWidth={1.7}
            strokeJoin="round"
            color={color}
          />
        )}

        {name === 'gamepad' && (
          <Group>
            <Path
              path="M 6.5 7.5 L 17.5 7.5 C 20 7.5, 21.8 9.6, 22 12.5 L 22.4 16.2 C 22.6 18, 21.2 19.3, 19.6 19.3 C 18.4 19.3, 17.5 18.6, 16.8 17.6 L 15.4 15.8 L 8.6 15.8 L 7.2 17.6 C 6.5 18.6, 5.6 19.3, 4.4 19.3 C 2.8 19.3, 1.4 18, 1.6 16.2 L 2 12.5 C 2.2 9.6, 4 7.5, 6.5 7.5 Z"
              style="stroke"
              strokeWidth={1.8}
              strokeJoin="round"
              color={color}
            />
            <Line p1={vec(6.5, 11.5)} p2={vec(10.5, 11.5)} color={color} strokeWidth={1.8} strokeCap="round" />
            <Line p1={vec(8.5, 9.5)} p2={vec(8.5, 13.5)} color={color} strokeWidth={1.8} strokeCap="round" />
            <Circle cx={15.6} cy={10.5} r={1.15} color={color} />
            <Circle cx={17.8} cy={12.5} r={1.15} color={color} />
          </Group>
        )}

        {name === 'bolt' && (
          <Path path="M 13.5 2 L 5 13.5 L 11.5 13.5 L 9.8 22 L 19 10.5 L 12.5 10.5 Z">
            <LinearGradient start={vec(10, 2)} end={vec(14, 22)} colors={['#fff275', '#f7b914']} />
          </Path>
        )}

        {name === 'plus' && (
          <Group>
            <Line p1={vec(12, 5.5)} p2={vec(12, 18.5)} color={color} strokeWidth={2.4} strokeCap="round" />
            <Line p1={vec(5.5, 12)} p2={vec(18.5, 12)} color={color} strokeWidth={2.4} strokeCap="round" />
          </Group>
        )}

        {name === 'qr' && (
          <Group>
            <RoundedRect x={3.5} y={3.5} width={6.5} height={6.5} r={1.3} style="stroke" strokeWidth={1.8} color={color} />
            <RoundedRect x={14} y={3.5} width={6.5} height={6.5} r={1.3} style="stroke" strokeWidth={1.8} color={color} />
            <RoundedRect x={3.5} y={14} width={6.5} height={6.5} r={1.3} style="stroke" strokeWidth={1.8} color={color} />
            <Rect x={14} y={14} width={2.6} height={2.6} color={color} />
            <Rect x={18} y={14} width={2.6} height={2.6} color={color} />
            <Rect x={14} y={18} width={2.6} height={2.6} color={color} />
            <Rect x={18} y={18} width={2.6} height={2.6} color={color} />
          </Group>
        )}

        {name === 'home' && (
          <Path
            path="M 4.5 10.8 L 12 4.2 L 19.5 10.8 L 19.5 19.2 C 19.5 19.8, 19 20.2, 18.4 20.2 L 14.4 20.2 L 14.4 14.2 L 9.6 14.2 L 9.6 20.2 L 5.6 20.2 C 5 20.2, 4.5 19.8, 4.5 19.2 Z"
            style="stroke"
            strokeWidth={1.9}
            strokeJoin="round"
            strokeCap="round"
            color={color}
          />
        )}

        {name === 'friends' && (
          <Group>
            <Circle cx={9} cy={8.5} r={3.3} style="stroke" strokeWidth={1.8} color={color} />
            <Path
              path="M 3 19 C 3 15.2, 5.8 13.5, 9 13.5 C 12.2 13.5, 15 15.2, 15 19"
              style="stroke"
              strokeWidth={1.8}
              strokeCap="round"
              color={color}
            />
            <Circle cx={16.5} cy={9.5} r={2.5} style="stroke" strokeWidth={1.7} color={color} />
            <Path
              path="M 15.5 14 C 18.2 14.3, 20.5 15.8, 20.8 19"
              style="stroke"
              strokeWidth={1.7}
              strokeCap="round"
              color={color}
            />
          </Group>
        )}

        {name === 'book' && (
          <Group>
            <RoundedRect
              x={4.8}
              y={3.5}
              width={14.4}
              height={17}
              r={2.8}
              style="stroke"
              strokeWidth={1.9}
              color={color}
            />
            <Line p1={vec(8.8, 3.8)} p2={vec(8.8, 20.2)} color={color} strokeWidth={1.8} />
            <Line p1={vec(11.6, 8.8)} p2={vec(16.2, 8.8)} color={color} strokeWidth={1.8} strokeCap="round" />
            <Line p1={vec(11.6, 12.6)} p2={vec(16.2, 12.6)} color={color} strokeWidth={1.8} strokeCap="round" />
          </Group>
        )}

        {name === 'user' && (
          <Group>
            <Circle cx={12} cy={8.2} r={3.8} style="stroke" strokeWidth={1.9} color={color} />
            <Path
              path="M 4.5 19.8 C 4.5 15.6, 7.6 13.8, 12 13.8 C 16.4 13.8, 19.5 15.6, 19.5 19.8"
              style="stroke"
              strokeWidth={1.9}
              strokeCap="round"
              color={color}
            />
          </Group>
        )}

        {name === 'chevron' && (
          <Path
            path="M 9.5 6.5 L 15 12 L 9.5 17.5"
            style="stroke"
            strokeWidth={2.2}
            strokeCap="round"
            strokeJoin="round"
            color={color}
          />
        )}

        {name === 'back' && (
          <Path
            path="M 14.5 6.5 L 9 12 L 14.5 17.5"
            style="stroke"
            strokeWidth={2.2}
            strokeCap="round"
            strokeJoin="round"
            color={color}
          />
        )}

        {name === 'close' && (
          <Group>
            <Line p1={vec(7, 7)} p2={vec(17, 17)} color={color} strokeWidth={2.2} strokeCap="round" />
            <Line p1={vec(17, 7)} p2={vec(7, 17)} color={color} strokeWidth={2.2} strokeCap="round" />
          </Group>
        )}

        {name === 'play' && (
          <Path
            path="M 7.5 5.4 C 7.5 4.5, 8.5 4, 9.3 4.5 L 18.8 10.9 C 19.5 11.4, 19.5 12.6, 18.8 13.1 L 9.3 19.5 C 8.5 20, 7.5 19.5, 7.5 18.6 Z"
            color={color}
          />
        )}

        {name === 'chat' && (
          <Group>
            <Path
              path="M 4.5 6.8 C 4.5 5.2, 5.8 4, 7.4 4 L 16.6 4 C 18.2 4, 19.5 5.2, 19.5 6.8 L 19.5 14.2 C 19.5 15.8, 18.2 17, 16.6 17 L 10.6 17 L 6.2 20.2 C 5.5 20.7, 4.5 20.2, 4.5 19.3 Z"
              style="stroke"
              strokeWidth={1.85}
              strokeJoin="round"
              strokeCap="round"
              color={color}
            />
            <Circle cx={9} cy={10.5} r={1.05} color={color} />
            <Circle cx={12} cy={10.5} r={1.05} color={color} />
            <Circle cx={15} cy={10.5} r={1.05} color={color} />
          </Group>
        )}

        {name === 'volume' && (
          <Group>
            <Path
              path="M 4.5 9.5 L 8.2 9.5 L 13 5.5 L 13 18.5 L 8.2 14.5 L 4.5 14.5 Z"
              style="stroke"
              strokeWidth={1.85}
              strokeJoin="round"
              color={color}
            />
            <Path
              path="M 16.2 8.8 C 17.6 10.3, 17.6 13.7, 16.2 15.2"
              style="stroke"
              strokeWidth={1.85}
              strokeCap="round"
              color={color}
            />
            <Path
              path="M 18.8 6.4 C 21.2 9.3, 21.2 14.7, 18.8 17.6"
              style="stroke"
              strokeWidth={1.85}
              strokeCap="round"
              color={color}
            />
          </Group>
        )}

        {name === 'volumeOff' && (
          <Group>
            <Path
              path="M 4.5 9.5 L 8.2 9.5 L 13 5.5 L 13 18.5 L 8.2 14.5 L 4.5 14.5 Z"
              style="stroke"
              strokeWidth={1.85}
              strokeJoin="round"
              color={color}
            />
            <Line p1={vec(16.2, 9.2)} p2={vec(20.6, 14.8)} color={color} strokeWidth={1.9} strokeCap="round" />
            <Line p1={vec(20.6, 9.2)} p2={vec(16.2, 14.8)} color={color} strokeWidth={1.9} strokeCap="round" />
          </Group>
        )}

        {name === 'mic' && (
          <Group>
            <RoundedRect
              x={8.8}
              y={3.6}
              width={6.4}
              height={10.2}
              r={3.2}
              style="stroke"
              strokeWidth={1.85}
              color={color}
            />
            <Path
              path="M 6.2 11.4 C 6.2 14.8, 8.8 17.2, 12 17.2 C 15.2 17.2, 17.8 14.8, 17.8 11.4"
              style="stroke"
              strokeWidth={1.85}
              strokeCap="round"
              color={color}
            />
            <Line p1={vec(12, 17.2)} p2={vec(12, 20.4)} color={color} strokeWidth={1.85} strokeCap="round" />
            <Line p1={vec(9, 20.4)} p2={vec(15, 20.4)} color={color} strokeWidth={1.85} strokeCap="round" />
          </Group>
        )}

        {name === 'micOff' && (
          <Group>
            <RoundedRect
              x={8.8}
              y={3.6}
              width={6.4}
              height={10.2}
              r={3.2}
              style="stroke"
              strokeWidth={1.8}
              color={color}
            />
            <Path
              path="M 6.2 11.4 C 6.2 14.8, 8.8 17.2, 12 17.2 C 15.2 17.2, 17.8 14.8, 17.8 11.4"
              style="stroke"
              strokeWidth={1.8}
              strokeCap="round"
              color={color}
            />
            <Line p1={vec(12, 17.2)} p2={vec(12, 20.4)} color={color} strokeWidth={1.8} strokeCap="round" />
            <Line p1={vec(4.5, 4.5)} p2={vec(19.5, 19.5)} color={color} strokeWidth={1.9} strokeCap="round" />
          </Group>
        )}

        {name === 'haptics' && (
          <Group>
            <RoundedRect
              x={8.2}
              y={4.2}
              width={7.6}
              height={15.6}
              r={2}
              style="stroke"
              strokeWidth={1.85}
              color={color}
            />
            <Line p1={vec(11, 17)} p2={vec(13, 17)} color={color} strokeWidth={1.8} strokeCap="round" />
            <Path
              path="M 5.4 8.2 C 4.2 10.2, 4.2 13.8, 5.4 15.8"
              style="stroke"
              strokeWidth={1.8}
              strokeCap="round"
              color={color}
            />
            <Path
              path="M 18.6 8.2 C 19.8 10.2, 19.8 13.8, 18.6 15.8"
              style="stroke"
              strokeWidth={1.8}
              strokeCap="round"
              color={color}
            />
          </Group>
        )}

        {name === 'dice' && (
          <Group>
            <RoundedRect
              x={4}
              y={4}
              width={16}
              height={16}
              r={3.8}
              style="stroke"
              strokeWidth={1.9}
              color={color}
            />
            <Circle cx={8.5} cy={8.5} r={1.25} color={color} />
            <Circle cx={15.5} cy={8.5} r={1.25} color={color} />
            <Circle cx={12} cy={12} r={1.25} color={color} />
            <Circle cx={8.5} cy={15.5} r={1.25} color={color} />
            <Circle cx={15.5} cy={15.5} r={1.25} color={color} />
          </Group>
        )}
      </Group>
    </Canvas>
  );
});
