import {
  ClipOp,
  PaintStyle,
  Skia,
  StrokeCap,
  TileMode,
  type SkCanvas,
} from '@shopify/react-native-skia';
import type { PlayerColor } from '../../../shared/domain/types';
import {
  BASE_SLOTS,
  BOARD_BASES,
  HOME_PATHS,
  SAFE_CELLS,
  TRACK_PATH,
} from '../ludo/board.constants';
import { COLOR_PALETTE } from './colors';

interface LudoBoardPalette {
  surface: string;
  cellStroke: string;
  starNeutral: string;
  borderSubtle: string;
}

const LIGHT_PALETTE: LudoBoardPalette = {
  surface: '#f2eee4',
  cellStroke: '#b5bfce',
  starNeutral: '#7c8aa0',
  borderSubtle: 'rgba(24, 24, 27, 0.14)',
};

const DARK_PALETTE: LudoBoardPalette = {
  surface: '#161924',
  cellStroke: '#323952',
  starNeutral: '#8c97b5',
  borderSubtle: 'rgba(148, 163, 184, 0.18)',
};

function makeGradientShader(
  color: PlayerColor,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
) {
  const pal = COLOR_PALETTE[color];
  return Skia.Shader.MakeLinearGradient(
    { x: x0, y: y0 },
    { x: x1, y: y1 },
    [Skia.Color(pal.main), Skia.Color(pal.board), Skia.Color(pal.dark)],
    [0, 0.5, 1],
    TileMode.Clamp,
  );
}

function drawStar(canvas: SkCanvas, cx: number, cy: number, color: string) {
  const builder = Skia.PathBuilder.Make();
  builder
    .moveTo(cx, cy - 10)
    .lineTo(cx + 2.9, cy - 3.1)
    .lineTo(cx + 10, cy - 2.6)
    .lineTo(cx + 4.5, cy + 1.9)
    .lineTo(cx + 6.2, cy + 9)
    .lineTo(cx, cy + 5)
    .lineTo(cx - 6.2, cy + 9)
    .lineTo(cx - 4.5, cy + 1.9)
    .lineTo(cx - 10, cy - 2.6)
    .lineTo(cx - 2.9, cy - 3.1)
    .close();
  const path = builder.build();
  builder.dispose();

  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color(color));
  canvas.drawPath(path, paint);
  path.dispose();
  paint.dispose();
}

function drawEntryArrow(
  canvas: SkCanvas,
  cx: number,
  cy: number,
  angleDeg: number,
  color: string,
) {
  const builder = Skia.PathBuilder.Make();
  builder
    .moveTo(-7, -5)
    .lineTo(2, -5)
    .lineTo(2, -9)
    .lineTo(9, 0)
    .lineTo(2, 9)
    .lineTo(2, 5)
    .lineTo(-7, 5)
    .close();
  const path = builder.build();
  builder.dispose();

  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color(color));
  paint.setAlphaf(0.72);

  canvas.save();
  canvas.translate(cx, cy);
  if (angleDeg) canvas.rotate(angleDeg, 0, 0);
  canvas.drawPath(path, paint);
  canvas.restore();

  path.dispose();
  paint.dispose();
}

function drawTriangle(
  canvas: SkCanvas,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  color: PlayerColor,
) {
  const builder = Skia.PathBuilder.Make();
  builder.moveTo(x1, y1).lineTo(x2, y2).lineTo(x3, y3).close();
  const path = builder.build();
  builder.dispose();

  const minX = Math.min(x1, x2, x3);
  const minY = Math.min(y1, y2, y3);
  const maxX = Math.max(x1, x2, x3);
  const maxY = Math.max(y1, y2, y3);
  const shader = makeGradientShader(color, minX, minY, maxX, maxY);

  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setShader(shader);
  canvas.drawPath(path, paint);

  paint.dispose();
  shader.dispose();
  path.dispose();
}

/**
 * Draws the 600x600 Ludo board vector artwork directly onto a Skia canvas.
 */
export function drawLudoBoard(canvas: SkCanvas, dark: boolean, rotation: number) {
  const theme = dark ? DARK_PALETTE : LIGHT_PALETTE;
  const fillPaint = Skia.Paint();
  fillPaint.setAntiAlias(true);

  const strokePaint = Skia.Paint();
  strokePaint.setAntiAlias(true);
  strokePaint.setStyle(PaintStyle.Stroke);

  const yardShadowFilter = Skia.ImageFilter.MakeDropShadow(
    0,
    2,
    3,
    3,
    Skia.Color('rgba(0, 0, 0, 0.16)'),
    null,
  );
  const shadowCardPaint = Skia.Paint();
  shadowCardPaint.setAntiAlias(true);
  shadowCardPaint.setColor(Skia.Color(theme.surface));
  shadowCardPaint.setImageFilter(yardShadowFilter);

  // Outer board surface clipped to rounded corners
  const outerRRect = Skia.RRectXY(Skia.XYWHRect(0, 0, 600, 600), 18, 18);
  canvas.save();
  canvas.clipRRect(outerRRect, ClipOp.Intersect, true);

  fillPaint.setColor(Skia.Color(theme.surface));
  canvas.drawRRect(outerRRect, fillPaint);

  if (rotation) {
    canvas.rotate(rotation, 300, 300);
  }

  // 1. 4 Corner Yards
  for (const base of BOARD_BASES) {
    const pal = COLOR_PALETTE[base.color];
    const slots = BASE_SLOTS[base.color];

    const yardShader = makeGradientShader(
      base.color,
      base.x,
      base.y,
      base.x + 240,
      base.y + 240,
    );
    const yardPaint = Skia.Paint();
    yardPaint.setAntiAlias(true);
    yardPaint.setShader(yardShader);
    canvas.drawRRect(
      Skia.RRectXY(Skia.XYWHRect(base.x, base.y, 240, 240), 14, 14),
      yardPaint,
    );
    yardPaint.dispose();
    yardShader.dispose();

    // Inner yard card with drop shadow
    canvas.drawRRect(
      Skia.RRectXY(Skia.XYWHRect(base.x + 34, base.y + 34, 172, 172), 22, 22),
      shadowCardPaint,
    );

    // Permanent upright oval pawn docks
    for (const [slotRow, slotCol] of slots) {
      const cx = slotCol * 40;
      const cy = slotRow * 40;

      canvas.save();
      if (rotation) {
        canvas.rotate(-rotation, cx, cy);
      }

      const dockRect = Skia.RRectXY(Skia.XYWHRect(cx - 25, cy - 33, 50, 56), 25, 25);
      fillPaint.setColor(Skia.Color(pal.main));
      fillPaint.setAlphaf(0.11);
      canvas.drawRRect(dockRect, fillPaint);

      strokePaint.setColor(Skia.Color(pal.main));
      strokePaint.setAlphaf(0.58);
      strokePaint.setStrokeWidth(2.2);
      canvas.drawRRect(dockRect, strokePaint);

      fillPaint.setColor(Skia.Color(pal.main));
      fillPaint.setAlphaf(0.14);
      canvas.drawOval(Skia.XYWHRect(cx - 14.5, cy + 8.5 - 6, 29, 12), fillPaint);

      canvas.restore();
    }
  }

  // Reset paint alphas after yards
  fillPaint.setAlphaf(1);
  strokePaint.setAlphaf(1);

  // 2. 52-Cell Outer Track
  strokePaint.setColor(Skia.Color(theme.cellStroke));
  strokePaint.setStrokeWidth(1.2);

  TRACK_PATH.forEach(([row, col], index) => {
    const startColor: PlayerColor | null =
      index === 0
        ? 'red'
        : index === 13
          ? 'green'
          : index === 26
            ? 'yellow'
            : index === 39
              ? 'blue'
              : null;
    const isSafe = SAFE_CELLS.has(index);
    const cellRect = Skia.XYWHRect(col * 40, row * 40, 40, 40);

    fillPaint.setColor(
      Skia.Color(startColor ? COLOR_PALETTE[startColor].board : theme.surface),
    );
    canvas.drawRect(cellRect, fillPaint);
    canvas.drawRect(cellRect, strokePaint);

    const cx = col * 40 + 20;
    const cy = row * 40 + 20;

    if (isSafe) {
      drawStar(canvas, cx, cy, startColor ? '#ffffff' : theme.starNeutral);
    }
    if (index === 50) drawEntryArrow(canvas, cx, cy, 0, COLOR_PALETTE.red.board);
    if (index === 11) drawEntryArrow(canvas, cx, cy, 90, COLOR_PALETTE.green.board);
    if (index === 24) drawEntryArrow(canvas, cx, cy, 180, COLOR_PALETTE.yellow.board);
    if (index === 37) drawEntryArrow(canvas, cx, cy, 270, COLOR_PALETTE.blue.board);
  });

  // 3. Colored Home Stretch Lanes
  strokePaint.setColor(Skia.Color('#ffffff99'));
  strokePaint.setStrokeWidth(1.2);
  for (const [color, path] of Object.entries(HOME_PATHS) as [
    PlayerColor,
    [number, number][],
  ][]) {
    fillPaint.setColor(Skia.Color(COLOR_PALETTE[color].board));
    for (const [row, col] of path) {
      const cellRect = Skia.XYWHRect(col * 40, row * 40, 40, 40);
      canvas.drawRect(cellRect, fillPaint);
      canvas.drawRect(cellRect, strokePaint);
    }
  }

  // 4. Center Finish Crown (240..360)
  drawTriangle(canvas, 240, 240, 360, 240, 300, 300, 'green');
  drawTriangle(canvas, 360, 240, 360, 360, 300, 300, 'yellow');
  drawTriangle(canvas, 360, 360, 240, 360, 300, 300, 'blue');
  drawTriangle(canvas, 240, 360, 240, 240, 300, 300, 'red');

  strokePaint.setColor(Skia.Color('#ffffff'));
  strokePaint.setAlphaf(0.55);
  strokePaint.setStrokeWidth(1.5);
  strokePaint.setStrokeCap(StrokeCap.Round);
  canvas.drawLine(241, 241, 359, 359, strokePaint);
  canvas.drawLine(359, 241, 241, 359, strokePaint);

  strokePaint.setAlphaf(1);
  strokePaint.setStrokeCap(StrokeCap.Butt);
  strokePaint.setColor(Skia.Color(theme.cellStroke));
  strokePaint.setStrokeWidth(1.2);
  canvas.drawRect(Skia.XYWHRect(240, 240, 120, 120), strokePaint);

  // Center crown badge with drop shadow
  canvas.drawCircle(300, 300, 21, shadowCardPaint);

  strokePaint.setColor(Skia.Color('#ffc933'));
  strokePaint.setAlphaf(0.85);
  strokePaint.setStrokeWidth(2);
  canvas.drawCircle(300, 300, 17, strokePaint);

  drawStar(canvas, 300, 300, '#f5b800');

  // 5. Subtle inner board edge
  strokePaint.setAlphaf(1);
  strokePaint.setColor(Skia.Color(theme.borderSubtle));
  strokePaint.setStrokeWidth(1.5);
  canvas.drawRRect(
    Skia.RRectXY(Skia.XYWHRect(0.75, 0.75, 598.5, 598.5), 14, 14),
    strokePaint,
  );

  canvas.restore();

  shadowCardPaint.dispose();
  yardShadowFilter.dispose();
  strokePaint.dispose();
  fillPaint.dispose();
}
