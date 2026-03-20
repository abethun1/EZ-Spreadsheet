export type CellCoord = {
  row: number;
  col: number;
};

export function isArrowKey(key: string): boolean {
  return (
    key === "ArrowUp" ||
    key === "ArrowDown" ||
    key === "ArrowLeft" ||
    key === "ArrowRight"
  );
}

export function getNextCellFromKey(
  key: string,
  current: CellCoord,
  maxRows: number,
  maxCols: number
): CellCoord {
  let { row, col } = current;

  switch (key) {
    case "ArrowUp":
      row = Math.max(0, row - 1);
      break;
    case "ArrowDown":
      row = Math.min(maxRows - 1, row + 1);
      break;
    case "ArrowLeft":
      col = Math.max(0, col - 1);
      break;
    case "ArrowRight":
      col = Math.min(maxCols - 1, col + 1);
      break;
    default:
      break;
  }

  return { row, col };
}

export function isCellInRange(
  cell: CellCoord,
  start: CellCoord,
  end: CellCoord
): boolean {
  const minRow = Math.min(start.row, end.row);
  const maxRow = Math.max(start.row, end.row);
  const minCol = Math.min(start.col, end.col);
  const maxCol = Math.max(start.col, end.col);

  return (
    cell.row >= minRow &&
    cell.row <= maxRow &&
    cell.col >= minCol &&
    cell.col <= maxCol
  );
}
