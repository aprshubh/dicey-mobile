import type { PlayerColor } from '../../../shared/domain/types.ts';

export interface PlayerColorSwatch {
  main: string;
  board: string;
  dark: string;
}

export const COLOR_PALETTE: Record<PlayerColor, PlayerColorSwatch> = {
  red: {
    main: '#ff5c6c',
    board: '#e84354',
    dark: '#d42e40',
  },
  green: {
    main: '#2ec971',
    board: '#22b060',
    dark: '#18964e',
  },
  yellow: {
    main: '#ffc933',
    board: '#eab018',
    dark: '#d69700',
  },
  blue: {
    main: '#22a7f2',
    board: '#138fde',
    dark: '#0076c7',
  },
};

export const COLOR_HEX: Record<PlayerColor, string> = {
  red: COLOR_PALETTE.red.main,
  green: COLOR_PALETTE.green.main,
  yellow: COLOR_PALETTE.yellow.main,
  blue: COLOR_PALETTE.blue.main,
};
