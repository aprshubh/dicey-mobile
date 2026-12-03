import React, { memo } from 'react';
import type { VectorIconName } from './VectorIcons';

export type { VectorIconName };

/**
 * CanvasKit-independent SVG vector icons for Expo Web.
 * Ensures shared navigation, auth, settings, and loading screens render
 * immediately on cold web routes without waiting for Skia WASM.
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
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {name === 'copy' && (
        <path d="M 8 16 H 5 A 2 2 0 0 1 3 14 V 5 A 2 2 0 0 1 5 3 H 14 A 2 2 0 0 1 16 5 V 8 M 10 8 H 19 A 2 2 0 0 1 21 10 V 19 A 2 2 0 0 1 19 21 H 10 A 2 2 0 0 1 8 19 V 10 A 2 2 0 0 1 10 8 Z"
          stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
      )}
      {name === 'share' && (
        <path d="M 12 15 V 3 M 8 7 L 12 3 L 16 7 M 7 10 H 6 A 2 2 0 0 0 4 12 V 19 A 2 2 0 0 0 6 21 H 18 A 2 2 0 0 0 20 19 V 12 A 2 2 0 0 0 18 10 H 17"
          stroke={color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />
      )}
      {name === 'refresh' && (
        <path d="M 20 4 V 9 H 15 M 20 9 A 8 8 0 1 0 20 15"
          stroke={color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />
      )}
      {name === 'bell' && (
        <path
          d="M 10 20 Q 12 22 14 20 M 5 17 H 19 L 17.5 15 V 10 A 5.5 5.5 0 0 0 6.5 10 V 15 Z"
          stroke={color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round"
        />
      )}
      {name === 'settings' && (
        <g>
          <path
            d="M 12 8.5 A 3.5 3.5 0 1 0 12 15.5 A 3.5 3.5 0 1 0 12 8.5 Z"
            stroke={color}
            strokeWidth={1.9}
          />
          <path
            d="M 19.4 15 A 1.65 1.65 0 0 0 19.73 16.82 L 19.79 16.88 A 2 2 0 1 1 16.96 19.71 L 16.9 19.65 A 1.65 1.65 0 0 0 15.08 19.32 A 1.65 1.65 0 0 0 14.08 20.83 L 14.08 21 A 2 2 0 1 1 10.08 21 L 10.08 20.91 A 1.65 1.65 0 0 0 9 19.4 A 1.65 1.65 0 0 0 7.18 19.73 L 7.12 19.79 A 2 2 0 1 1 4.29 16.96 L 4.35 16.9 A 1.65 1.65 0 0 0 4.68 15.08 A 1.65 1.65 0 0 0 3.17 14.08 L 3 14.08 A 2 2 0 1 1 3 10.08 L 3.09 10.08 A 1.65 1.65 0 0 0 4.6 9 A 1.65 1.65 0 0 0 4.27 7.18 L 4.21 7.12 A 2 2 0 1 1 7.04 4.29 L 7.1 4.35 A 1.65 1.65 0 0 0 8.92 4.68 A 1.65 1.65 0 0 0 9.92 3.17 L 9.92 3 A 2 2 0 1 1 13.92 3 L 13.92 3.09 A 1.65 1.65 0 0 0 15 4.6 A 1.65 1.65 0 0 0 16.82 4.27 L 16.88 4.21 A 2 2 0 1 1 19.71 7.04 L 19.65 7.1 A 1.65 1.65 0 0 0 19.32 8.92 A 1.65 1.65 0 0 0 20.83 9.92 L 21 9.92 A 2 2 0 1 1 21 13.92 L 20.91 13.92 A 1.65 1.65 0 0 0 19.4 15 Z"
            stroke={color}
            strokeWidth={1.75}
            strokeLinejoin="round"
          />
        </g>
      )}

      {name === 'globe' && (
        <g>
          <circle cx={12} cy={12} r={8.5} stroke={color} strokeWidth={1.7} />
          <ellipse cx={12} cy={12} rx={4} ry={8.5} stroke={color} strokeWidth={1.5} />
          <line x1={3.8} y1={12} x2={20.2} y2={12} stroke={color} strokeWidth={1.5} />
          <line x1={5.2} y1={8} x2={18.8} y2={8} stroke={color} strokeWidth={1.3} />
          <line x1={5.2} y1={16} x2={18.8} y2={16} stroke={color} strokeWidth={1.3} />
        </g>
      )}

      {name === 'offline' && (
        <g>
          <path d="M 4 9.5 C 8.5 5.5, 15.5 5.5, 20 9.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <path d="M 7 13 C 9.8 10.5, 14.2 10.5, 17 13" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <circle cx={12} cy={16.8} r={1.6} fill={color} />
          <line x1={4.5} y1={4.5} x2={19.5} y2={19.5} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      )}

      {name === 'sparkle' && (
        <path
          d="M 12 3 Q 12.6 11.4 21 12 Q 12.6 12.6 12 21 Q 11.4 12.6 3 12 Q 11.4 11.4 12 3 Z"
          stroke={color}
          strokeWidth={1.7}
          strokeLinejoin="round"
        />
      )}

      {name === 'gamepad' && (
        <g>
          <path
            d="M 6.5 7.5 L 17.5 7.5 C 20 7.5, 21.8 9.6, 22 12.5 L 22.4 16.2 C 22.6 18, 21.2 19.3, 19.6 19.3 C 18.4 19.3, 17.5 18.6, 16.8 17.6 L 15.4 15.8 L 8.6 15.8 L 7.2 17.6 C 6.5 18.6, 5.6 19.3, 4.4 19.3 C 2.8 19.3, 1.4 18, 1.6 16.2 L 2 12.5 C 2.2 9.6, 4 7.5, 6.5 7.5 Z"
            stroke={color}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <line x1={6.5} y1={11.5} x2={10.5} y2={11.5} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <line x1={8.5} y1={9.5} x2={8.5} y2={13.5} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <circle cx={15.6} cy={10.5} r={1.15} fill={color} />
          <circle cx={17.8} cy={12.5} r={1.15} fill={color} />
        </g>
      )}

      {name === 'bolt' && (
        <g>
          <defs>
            <linearGradient id="dicey-bolt-grad" x1="10" y1="2" x2="14" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fff275" />
              <stop offset="100%" stopColor="#f7b914" />
            </linearGradient>
          </defs>
          <path d="M 13.5 2 L 5 13.5 L 11.5 13.5 L 9.8 22 L 19 10.5 L 12.5 10.5 Z" fill="url(#dicey-bolt-grad)" />
        </g>
      )}

      {name === 'plus' && (
        <g>
          <line x1={12} y1={5.5} x2={12} y2={18.5} stroke={color} strokeWidth={2.4} strokeLinecap="round" />
          <line x1={5.5} y1={12} x2={18.5} y2={12} stroke={color} strokeWidth={2.4} strokeLinecap="round" />
        </g>
      )}

      {name === 'qr' && (
        <g>
          <rect x={3.5} y={3.5} width={6.5} height={6.5} rx={1.3} stroke={color} strokeWidth={1.8} />
          <rect x={14} y={3.5} width={6.5} height={6.5} rx={1.3} stroke={color} strokeWidth={1.8} />
          <rect x={3.5} y={14} width={6.5} height={6.5} rx={1.3} stroke={color} strokeWidth={1.8} />
          <rect x={14} y={14} width={2.6} height={2.6} fill={color} />
          <rect x={18} y={14} width={2.6} height={2.6} fill={color} />
          <rect x={14} y={18} width={2.6} height={2.6} fill={color} />
          <rect x={18} y={18} width={2.6} height={2.6} fill={color} />
        </g>
      )}

      {name === 'home' && (
        <path
          d="M 4.5 10.8 L 12 4.2 L 19.5 10.8 L 19.5 19.2 C 19.5 19.8, 19 20.2, 18.4 20.2 L 14.4 20.2 L 14.4 14.2 L 9.6 14.2 L 9.6 20.2 L 5.6 20.2 C 5 20.2, 4.5 19.8, 4.5 19.2 Z"
          stroke={color}
          strokeWidth={1.9}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}

      {name === 'friends' && (
        <g>
          <circle cx={9} cy={8.5} r={3.3} stroke={color} strokeWidth={1.8} />
          <path d="M 3 19 C 3 15.2, 5.8 13.5, 9 13.5 C 12.2 13.5, 15 15.2, 15 19" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <circle cx={16.5} cy={9.5} r={2.5} stroke={color} strokeWidth={1.7} />
          <path d="M 15.5 14 C 18.2 14.3, 20.5 15.8, 20.8 19" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
        </g>
      )}

      {name === 'book' && (
        <g>
          <rect x={4.8} y={3.5} width={14.4} height={17} rx={2.8} stroke={color} strokeWidth={1.9} />
          <line x1={8.8} y1={3.8} x2={8.8} y2={20.2} stroke={color} strokeWidth={1.8} />
          <line x1={11.6} y1={8.8} x2={16.2} y2={8.8} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <line x1={11.6} y1={12.6} x2={16.2} y2={12.6} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      )}

      {name === 'user' && (
        <g>
          <circle cx={12} cy={8.2} r={3.8} stroke={color} strokeWidth={1.9} />
          <path d="M 4.5 19.8 C 4.5 15.6, 7.6 13.8, 12 13.8 C 16.4 13.8, 19.5 15.6, 19.5 19.8" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
        </g>
      )}

      {name === 'chevron' && (
        <path d="M 9.5 6.5 L 15 12 L 9.5 17.5" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      )}

      {name === 'back' && (
        <path d="M 14.5 6.5 L 9 12 L 14.5 17.5" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      )}

      {name === 'close' && (
        <g>
          <line x1={7} y1={7} x2={17} y2={17} stroke={color} strokeWidth={2.2} strokeLinecap="round" />
          <line x1={17} y1={7} x2={7} y2={17} stroke={color} strokeWidth={2.2} strokeLinecap="round" />
        </g>
      )}

      {name === 'play' && (
        <path
          d="M 7.5 5.4 C 7.5 4.5, 8.5 4, 9.3 4.5 L 18.8 10.9 C 19.5 11.4, 19.5 12.6, 18.8 13.1 L 9.3 19.5 C 8.5 20, 7.5 19.5, 7.5 18.6 Z"
          fill={color}
        />
      )}

      {name === 'chat' && (
        <g>
          <path
            d="M 4.5 6.8 C 4.5 5.2, 5.8 4, 7.4 4 L 16.6 4 C 18.2 4, 19.5 5.2, 19.5 6.8 L 19.5 14.2 C 19.5 15.8, 18.2 17, 16.6 17 L 10.6 17 L 6.2 20.2 C 5.5 20.7, 4.5 20.2, 4.5 19.3 Z"
            stroke={color}
            strokeWidth={1.85}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <circle cx={9} cy={10.5} r={1.05} fill={color} />
          <circle cx={12} cy={10.5} r={1.05} fill={color} />
          <circle cx={15} cy={10.5} r={1.05} fill={color} />
        </g>
      )}

      {name === 'volume' && (
        <g>
          <path d="M 4.5 9.5 L 8.2 9.5 L 13 5.5 L 13 18.5 L 8.2 14.5 L 4.5 14.5 Z" stroke={color} strokeWidth={1.85} strokeLinejoin="round" />
          <path d="M 16.2 8.8 C 17.6 10.3, 17.6 13.7, 16.2 15.2" stroke={color} strokeWidth={1.85} strokeLinecap="round" />
          <path d="M 18.8 6.4 C 21.2 9.3, 21.2 14.7, 18.8 17.6" stroke={color} strokeWidth={1.85} strokeLinecap="round" />
        </g>
      )}

      {name === 'volumeOff' && (
        <g>
          <path d="M 4.5 9.5 L 8.2 9.5 L 13 5.5 L 13 18.5 L 8.2 14.5 L 4.5 14.5 Z" stroke={color} strokeWidth={1.85} strokeLinejoin="round" />
          <line x1={16.2} y1={9.2} x2={20.6} y2={14.8} stroke={color} strokeWidth={1.9} strokeLinecap="round" />
          <line x1={20.6} y1={9.2} x2={16.2} y2={14.8} stroke={color} strokeWidth={1.9} strokeLinecap="round" />
        </g>
      )}

      {name === 'mic' && (
        <g>
          <rect x={8.8} y={3.6} width={6.4} height={10.2} rx={3.2} stroke={color} strokeWidth={1.85} />
          <path d="M 6.2 11.4 C 6.2 14.8, 8.8 17.2, 12 17.2 C 15.2 17.2, 17.8 14.8, 17.8 11.4" stroke={color} strokeWidth={1.85} strokeLinecap="round" />
          <line x1={12} y1={17.2} x2={12} y2={20.4} stroke={color} strokeWidth={1.85} strokeLinecap="round" />
          <line x1={9} y1={20.4} x2={15} y2={20.4} stroke={color} strokeWidth={1.85} strokeLinecap="round" />
        </g>
      )}

      {name === 'micOff' && (
        <g>
          <rect x={8.8} y={3.6} width={6.4} height={10.2} rx={3.2} stroke={color} strokeWidth={1.8} />
          <path d="M 6.2 11.4 C 6.2 14.8, 8.8 17.2, 12 17.2 C 15.2 17.2, 17.8 14.8, 17.8 11.4" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <line x1={12} y1={17.2} x2={12} y2={20.4} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <line x1={4.5} y1={4.5} x2={19.5} y2={19.5} stroke={color} strokeWidth={1.9} strokeLinecap="round" />
        </g>
      )}

      {name === 'haptics' && (
        <g>
          <rect x={8.2} y={4.2} width={7.6} height={15.6} rx={2} stroke={color} strokeWidth={1.85} />
          <line x1={11} y1={17} x2={13} y2={17} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <path d="M 5.4 8.2 C 4.2 10.2, 4.2 13.8, 5.4 15.8" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <path d="M 18.6 8.2 C 19.8 10.2, 19.8 13.8, 18.6 15.8" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      )}

      {name === 'dice' && (
        <g>
          <rect x={4} y={4} width={16} height={16} rx={3.8} stroke={color} strokeWidth={1.9} />
          <circle cx={8.5} cy={8.5} r={1.25} fill={color} />
          <circle cx={15.5} cy={8.5} r={1.25} fill={color} />
          <circle cx={12} cy={12} r={1.25} fill={color} />
          <circle cx={8.5} cy={15.5} r={1.25} fill={color} />
          <circle cx={15.5} cy={15.5} r={1.25} fill={color} />
        </g>
      )}
    </svg>
  );
});
