import {
  ClipOp,
  PaintStyle,
  Skia,
  StrokeCap,
  StrokeJoin,
  TileMode,
  type SkCanvas,
  type SkTypeface,
} from '@shopify/react-native-skia';
import {
  SNL_BOARD_SIZE,
  SNL_CELL_PX,
  SNL_LADDERS,
  SNL_LADDERS_MAP,
  SNL_SNAKES,
  SNL_SNAKES_MAP,
} from '../snakes-and-ladders/snl.constants';
import {
  evalCubicBezier,
  getSnakeCurve,
  squareToGrid,
  squareToPixel,
} from '../snakes-and-ladders/snl.coordinates';

interface SnlBoardPalette {
  surface: string;
  tiles: readonly string[];
  tileLadder: string;
  tileSnake: string;
  gridStroke: string;
  numColor: string;
  snakeText: string;
  ladderText: string;
}

const LIGHT_PALETTE: SnlBoardPalette = {
  surface: '#f2eee4',
  tiles: ['#fffbeb', '#fef3c7', '#ecfdf5', '#eff6ff', '#fdf2f8'],
  tileLadder: '#dcfce7',
  tileSnake: '#fee2e2',
  gridStroke: 'rgba(17, 17, 20, 0.15)',
  numColor: 'rgba(17, 17, 20, 0.65)',
  snakeText: '#991b1b',
  ladderText: '#166534',
};

const DARK_PALETTE: SnlBoardPalette = {
  surface: '#161924',
  tiles: ['#202330', '#262938', '#1d2828', '#1d2534', '#282130'],
  tileLadder: '#1a3326',
  tileSnake: '#381e22',
  gridStroke: 'rgba(255, 255, 255, 0.12)',
  numColor: 'rgba(241, 245, 249, 0.76)',
  snakeText: '#fca5a5',
  ladderText: '#86efac',
};

/**
 * Draws the 600x600 Snakes & Ladders board vector artwork directly onto a Skia canvas.
 */
export function drawSnlBoard(
  canvas: SkCanvas,
  dark: boolean,
  typeface: SkTypeface | null,
) {
  const theme = dark ? DARK_PALETTE : LIGHT_PALETTE;

  const fillPaint = Skia.Paint();
  fillPaint.setAntiAlias(true);

  const strokePaint = Skia.Paint();
  strokePaint.setAntiAlias(true);
  strokePaint.setStyle(PaintStyle.Stroke);

  const textPaint = Skia.Paint();
  textPaint.setAntiAlias(true);

  const numFont = typeface ? Skia.Font(typeface, 11) : null;
  const finishFont = typeface ? Skia.Font(typeface, 12.5) : null;
  const startFont = typeface ? Skia.Font(typeface, 8.5) : null;

  // Outer board surface
  const outerRRect = Skia.RRectXY(Skia.XYWHRect(0, 0, 600, 600), 14, 14);
  fillPaint.setColor(Skia.Color(theme.surface));
  canvas.drawRRect(outerRRect, fillPaint);

  // Clip inner grid + overlays to rounded board
  canvas.save();
  canvas.clipRRect(outerRRect, ClipOp.Intersect, true);

  // 1. 10x10 Zig-Zag Grid
  for (let sq = 1; sq <= SNL_BOARD_SIZE; sq++) {
    const [row, col] = squareToGrid(sq);
    const x = col * SNL_CELL_PX;
    const y = row * SNL_CELL_PX;
    const isStart = sq === 1;
    const isFinish = sq === SNL_BOARD_SIZE;
    const isLadderBase = SNL_LADDERS_MAP[sq] !== undefined;
    const isSnakeHead = SNL_SNAKES_MAP[sq] !== undefined;
    const cellRect = Skia.XYWHRect(x, y, SNL_CELL_PX, SNL_CELL_PX);

    if (isFinish || isStart) {
      const shader = Skia.Shader.MakeLinearGradient(
        { x, y },
        { x: x + SNL_CELL_PX, y: y + SNL_CELL_PX },
        isFinish
          ? [Skia.Color('#fef08a'), Skia.Color('#fde047')]
          : [Skia.Color('#dcfce7'), Skia.Color('#bbf7d0')],
        [0, 1],
        TileMode.Clamp,
      );
      const gradPaint = Skia.Paint();
      gradPaint.setAntiAlias(true);
      gradPaint.setShader(shader);
      canvas.drawRect(cellRect, gradPaint);
      gradPaint.dispose();
      shader.dispose();
    } else {
      let tileColor = theme.tiles[(row * 3 + col) % theme.tiles.length];
      if (isLadderBase) tileColor = theme.tileLadder;
      else if (isSnakeHead) tileColor = theme.tileSnake;
      fillPaint.setColor(Skia.Color(tileColor));
      canvas.drawRect(cellRect, fillPaint);
    }

    strokePaint.setColor(Skia.Color(theme.gridStroke));
    strokePaint.setStrokeWidth(1.2);
    strokePaint.setStrokeCap(StrokeCap.Butt);
    strokePaint.setStrokeJoin(StrokeJoin.Miter);
    canvas.drawRect(cellRect, strokePaint);

    // Square number
    const activeFont = isFinish ? finishFont : numFont;
    if (activeFont) {
      const labelColor = isFinish
        ? '#78350f'
        : isStart
          ? '#14532d'
          : isSnakeHead
            ? theme.snakeText
            : isLadderBase
              ? theme.ladderText
              : theme.numColor;
      textPaint.setColor(Skia.Color(labelColor));
      canvas.drawText(String(sq), x + 6, y + 15, textPaint, activeFont);
    }

    // Start badge on Square 1
    if (isStart && startFont) {
      textPaint.setColor(Skia.Color('#14532d'));
      const startWidth = startFont.measureText('START').width;
      canvas.drawText(
        'START',
        x + SNL_CELL_PX / 2 - startWidth / 2,
        y + SNL_CELL_PX - 8,
        textPaint,
        startFont,
      );
    }

    // Trophy crown on Square 100
    if (isFinish) {
      const crownBuilder = Skia.PathBuilder.Make();
      crownBuilder
        .moveTo(x + 20, y + 44)
        .lineTo(x + 17, y + 27)
        .lineTo(x + 25, y + 33)
        .lineTo(x + 30, y + 23)
        .lineTo(x + 35, y + 33)
        .lineTo(x + 43, y + 27)
        .lineTo(x + 40, y + 44)
        .close();
      const crown = crownBuilder.build();
      crownBuilder.dispose();

      fillPaint.setColor(Skia.Color('#f59e0b'));
      canvas.drawPath(crown, fillPaint);

      strokePaint.setColor(Skia.Color('#78350f'));
      strokePaint.setStrokeWidth(1.6);
      strokePaint.setStrokeJoin(StrokeJoin.Round);
      canvas.drawPath(crown, strokePaint);
      crown.dispose();
    }

    // Subtle upward chevron at row turn squares (10, 20, ..., 90)
    if (sq % 10 === 0 && sq < SNL_BOARD_SIZE) {
      const chevronBuilder = Skia.PathBuilder.Make();
      chevronBuilder
        .moveTo(x + SNL_CELL_PX - 12, y + 13)
        .lineTo(x + SNL_CELL_PX - 8, y + 8)
        .lineTo(x + SNL_CELL_PX - 4, y + 13);
      const chevron = chevronBuilder.build();
      chevronBuilder.dispose();

      strokePaint.setColor(Skia.Color(theme.numColor));
      strokePaint.setStrokeWidth(1.5);
      strokePaint.setStrokeCap(StrokeCap.Round);
      strokePaint.setStrokeJoin(StrokeJoin.Round);
      canvas.drawPath(chevron, strokePaint);
      chevron.dispose();
    }
  }

  // Shared overlay drop shadow filter
  const overlayShadow = Skia.ImageFilter.MakeDropShadow(
    0,
    2,
    2.2,
    2.2,
    Skia.Color('rgba(17, 17, 20, 0.24)'),
    null,
  );
  const layerPaint = Skia.Paint();
  layerPaint.setImageFilter(overlayShadow);

  // 2. Wooden Arcade Ladders Overlay
  layerPaint.setAlphaf(0.92);
  canvas.saveLayer(layerPaint);
  strokePaint.setStrokeCap(StrokeCap.Round);
  strokePaint.setStrokeJoin(StrokeJoin.Round);

  for (const { from, to } of SNL_LADDERS) {
    const start = squareToPixel(from);
    const end = squareToPixel(to);
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const halfWidth = 8.5;
    const nx = -uy * halfWidth;
    const ny = ux * halfWidth;

    const trim = 8;
    const sx = start.x + ux * trim;
    const sy = start.y + uy * trim;
    const ex = end.x - ux * trim;
    const ey = end.y - uy * trim;

    const usableLen = Math.max(20, len - trim * 2);
    const rungCount = Math.max(3, Math.floor(usableLen / 20));

    // Rungs
    for (let idx = 0; idx < rungCount; idx++) {
      const t = (idx + 1) / (rungCount + 1);
      const cx = sx + (ex - sx) * t;
      const cy = sy + (ey - sy) * t;

      strokePaint.setColor(Skia.Color('#5c3317'));
      strokePaint.setStrokeWidth(5);
      canvas.drawLine(cx - nx, cy - ny, cx + nx, cy + ny, strokePaint);

      strokePaint.setColor(Skia.Color('#d97706'));
      strokePaint.setStrokeWidth(2.8);
      canvas.drawLine(cx - nx, cy - ny, cx + nx, cy + ny, strokePaint);
    }

    // Left rail
    strokePaint.setColor(Skia.Color('#5c3317'));
    strokePaint.setStrokeWidth(6.2);
    canvas.drawLine(sx - nx, sy - ny, ex - nx, ey - ny, strokePaint);
    strokePaint.setColor(Skia.Color('#f59e0b'));
    strokePaint.setStrokeWidth(3.4);
    canvas.drawLine(sx - nx, sy - ny, ex - nx, ey - ny, strokePaint);

    // Right rail
    strokePaint.setColor(Skia.Color('#5c3317'));
    strokePaint.setStrokeWidth(6.2);
    canvas.drawLine(sx + nx, sy + ny, ex + nx, ey + ny, strokePaint);
    strokePaint.setColor(Skia.Color('#f59e0b'));
    strokePaint.setStrokeWidth(3.4);
    canvas.drawLine(sx + nx, sy + ny, ex + nx, ey + ny, strokePaint);
  }
  canvas.restore();

  // 3. Stylized S-Curved Snakes Overlay
  layerPaint.setAlphaf(0.93);
  canvas.saveLayer(layerPaint);
  const bellyDash = Skia.PathEffect.MakeDash([6, 10], 0);
  const bellyPaint = Skia.Paint();
  bellyPaint.setAntiAlias(true);
  bellyPaint.setStyle(PaintStyle.Stroke);
  bellyPaint.setStrokeWidth(3.2);
  bellyPaint.setStrokeCap(StrokeCap.Round);
  bellyPaint.setPathEffect(bellyDash);

  for (const snake of SNL_SNAKES) {
    const { p0, c1, c2, p3 } = getSnakeCurve(snake.from, snake.to, snake.curveSign);
    const bodyBuilder = Skia.PathBuilder.Make();
    bodyBuilder.moveTo(p0.x, p0.y).cubicTo(c1.x, c1.y, c2.x, c2.y, p3.x, p3.y);
    const bodyPath = bodyBuilder.build();
    bodyBuilder.dispose();

    // Dark outline
    strokePaint.setColor(Skia.Color('#111114'));
    strokePaint.setStrokeWidth(12.5);
    strokePaint.setStrokeCap(StrokeCap.Round);
    canvas.drawPath(bodyPath, strokePaint);

    // Main colorful body
    strokePaint.setColor(Skia.Color(snake.bodyColor));
    strokePaint.setStrokeWidth(9.2);
    canvas.drawPath(bodyPath, strokePaint);

    // Lighter dashed belly highlight
    bellyPaint.setColor(Skia.Color(snake.bellyColor));
    bellyPaint.setAlphaf(0.72);
    canvas.drawPath(bodyPath, bellyPaint);

    bodyPath.dispose();

    // Dorsal spots
    const spotTs = [0.18, 0.34, 0.5, 0.66, 0.8];
    fillPaint.setColor(Skia.Color(snake.spotColor));
    fillPaint.setAlphaf(0.75);
    spotTs.forEach((t, idx) => {
      const pt = evalCubicBezier(p0, c1, c2, p3, t);
      canvas.drawCircle(pt.x, pt.y, idx === spotTs.length - 1 ? 2.1 : 2.8, fillPaint);
    });
    fillPaint.setAlphaf(1);

    // Tail tip
    fillPaint.setColor(Skia.Color(snake.bodyColor));
    canvas.drawCircle(p3.x, p3.y, 3.4, fillPaint);
    strokePaint.setColor(Skia.Color('#111114'));
    strokePaint.setStrokeWidth(1.4);
    canvas.drawCircle(p3.x, p3.y, 3.4, strokePaint);

    // Snake head with eyes and forked tongue
    const headAngleDeg = (Math.atan2(p0.y - c1.y, p0.x - c1.x) * 180) / Math.PI;
    canvas.save();
    canvas.translate(p0.x, p0.y);
    canvas.rotate(headAngleDeg, 0, 0);

    // Forked red tongue
    strokePaint.setColor(Skia.Color('#ef4444'));
    strokePaint.setStrokeWidth(1.6);
    strokePaint.setStrokeCap(StrokeCap.Round);
    canvas.drawLine(10, 0, 17, 0, strokePaint);
    canvas.drawLine(17, 0, 20, -2.6, strokePaint);
    canvas.drawLine(17, 0, 20, 2.6, strokePaint);

    // Head oval
    const headRect = Skia.XYWHRect(1 - 10.5, -8.2, 21, 16.4);
    fillPaint.setColor(Skia.Color(snake.bodyColor));
    canvas.drawOval(headRect, fillPaint);
    strokePaint.setColor(Skia.Color('#111114'));
    strokePaint.setStrokeWidth(1.8);
    canvas.drawOval(headRect, strokePaint);

    // Eyes
    fillPaint.setColor(Skia.Color('#ffffff'));
    strokePaint.setColor(Skia.Color('#111114'));
    strokePaint.setStrokeWidth(0.9);
    canvas.drawCircle(4.5, -3.4, 2.3, fillPaint);
    canvas.drawCircle(4.5, -3.4, 2.3, strokePaint);
    canvas.drawCircle(4.5, 3.4, 2.3, fillPaint);
    canvas.drawCircle(4.5, 3.4, 2.3, strokePaint);

    fillPaint.setColor(Skia.Color('#111114'));
    canvas.drawCircle(5.2, -3.4, 1.1, fillPaint);
    canvas.drawCircle(5.2, 3.4, 1.1, fillPaint);

    canvas.restore();
  }
  canvas.restore();

  // End clipped inner board
  canvas.restore();

  // Outer crisp border
  strokePaint.setColor(Skia.Color(theme.gridStroke));
  strokePaint.setStrokeWidth(1.2);
  canvas.drawRRect(
    Skia.RRectXY(Skia.XYWHRect(0.6, 0.6, 598.8, 598.8), 13.5, 13.5),
    strokePaint,
  );

  // Clean up native Skia resources
  bellyPaint.dispose();
  bellyDash?.dispose();
  layerPaint.dispose();
  overlayShadow.dispose();
  numFont?.dispose();
  finishFont?.dispose();
  startFont?.dispose();
  textPaint.dispose();
  strokePaint.dispose();
  fillPaint.dispose();
}
