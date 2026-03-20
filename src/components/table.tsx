import { useEffect, useMemo, useRef, useState } from "react";
import "../styles/table.css"
import {
  runTableFunction,
  type FunctionExecutionRequest,
  type FunctionExecutionResult,
} from "./functions";
import {
  getNextCellFromKey,
  isArrowKey,
  type CellCoord,
} from "./tableNavigation";

export type TableApi = {
    addRows: (count: number) => void;
    addCols: (count: number) => void;
    removeRows: (count: number) => void;
    removeCols: (count: number) => void;
    clearSelectedCell: () => boolean;
    sortBySelectedCol: () => boolean;
    sortBySelectedRow: () => boolean;
    createBlankTable: (rowCount: number, colCount: number) => void;
    importCsvText: (csvtext: string) => void;
    getData: () => string[][];
    clearAllCells: () => void;
    runFunction: (request: FunctionExecutionRequest) => FunctionExecutionResult;
    setFirstRowHeaderBold: (enabled: boolean) => void;
    setFirstColHeaderBold: (enabled: boolean) => void;
};

type TableProperties = {
    defaultRows?: number;
    defaultCols?: number;
    onApiReady?: (api: TableApi) => void;
    onHeaderSelectionChange?: (selection: HeaderSelection) => void;
    onActiveCellChange?: (cell: CellCoord | null) => void;
};

type FormulaMap = Record<string, FunctionExecutionRequest>;
type HeaderSelection = { rowIndex: number | null; colIndex: number | null };
const TABLE_FONT_FAMILY = "Arial, sans-serif";

let measureCanvas: HTMLCanvasElement | null = null;

function measureTextWidth(text: string, font: string): number {
  if (!text) return 0;

  if (typeof document === "undefined") {
    return text.length * 8;
  }

  if (!measureCanvas) {
    measureCanvas = document.createElement("canvas");
  }

  const context = measureCanvas.getContext("2d");
  if (!context) return text.length * 8;

  context.font = font;
  return context.measureText(text).width;
}

function estimateCellWidth(text: string, fontWeight = 400): number {
  const safeText = text.length > 0 ? text : " ";
  const font = `${fontWeight} 14px ${TABLE_FONT_FAMILY}`;
  const contentWidth = measureTextWidth(safeText, font);
  const horizontalPadding = 26;
  return Math.ceil(contentWidth + horizontalPadding);
}

function createGrid(rows: number, cols: number, fill = ""):string[][]
{
    return Array.from({ length: rows }, () => Array.from({ length: cols }, () => fill));
}

function cloneGrid(grid: string[][]): string[][] {
  return grid.map((row) => [...row]);
}

function compareCellValues(a: string, b: string): number {
  const aTrimmed = a.trim();
  const bTrimmed = b.trim();

  const aAsNumber = Number(aTrimmed);
  const bAsNumber = Number(bTrimmed);
  const aIsNumeric = aTrimmed.length > 0 && Number.isFinite(aAsNumber);
  const bIsNumeric = bTrimmed.length > 0 && Number.isFinite(bAsNumber);

  if (aIsNumeric && bIsNumeric) {
    return aAsNumber - bAsNumber;
  }

  return aTrimmed.localeCompare(bTrimmed, undefined, {
    sensitivity: "base",
    numeric: true,
  });
}

function deleteRowAt(grid: string[][], rowIndex: number): string[][] {
  return grid.filter((_, idx) => idx !== rowIndex);
}

function deleteColAt(grid: string[][], colIndex: number): string[][] {
  return grid.map((row) => row.filter((_, idx) => idx !== colIndex));
}

function gridsEqual(a: string[][], b: string[][]): boolean {
  if (a.length !== b.length) return false;
  for (let r = 0; r < a.length; r++) {
    if (a[r].length !== b[r].length) return false;
    for (let c = 0; c < a[r].length; c++) {
      if (a[r][c] !== b[r][c]) return false;
    }
  }
  return true;
}

function getCellKeyFromRef(cellRef: string): string | null {
  const trimmed = cellRef.trim().toUpperCase();
  const match = /^([A-Z]+)([1-9]\d*)$/.exec(trimmed);
  if (!match) return null;

  let col = 0;
  for (const ch of match[1]) {
    col = col * 26 + (ch.charCodeAt(0) - 64);
  }
  const row = Number(match[2]) - 1;
  const zeroBasedCol = col - 1;

  return `${row},${zeroBasedCol}`;
}

function getCellRefFromKey(cellKey: string): { row: number; col: number } | null {
  const [rowStr, colStr] = cellKey.split(",");
  const row = Number(rowStr);
  const col = Number(colStr);
  if (!Number.isInteger(row) || !Number.isInteger(col)) return null;
  return { row, col };
}

function parseCellRef(cell: string): { row: number; col: number } | null {
  return getCellRefFromKey(getCellKeyFromRef(cell) ?? "");
}

function toCellRef(row: number, col: number): string {
  return `${getColumnLabel(col)}${row + 1}`;
}

function shiftRefForRowDeletion(cellRef: string, deletedRow: number): string | null {
  const parsed = parseCellRef(cellRef);
  if (!parsed) return null;
  if (parsed.row === deletedRow) return null;
  const nextRow = parsed.row > deletedRow ? parsed.row - 1 : parsed.row;
  return toCellRef(nextRow, parsed.col);
}

function shiftRefForColDeletion(cellRef: string, deletedCol: number): string | null {
  const parsed = parseCellRef(cellRef);
  if (!parsed) return null;
  if (parsed.col === deletedCol) return null;
  const nextCol = parsed.col > deletedCol ? parsed.col - 1 : parsed.col;
  return toCellRef(parsed.row, nextCol);
}

function shiftRequestForRowDeletion(
  request: FunctionExecutionRequest,
  deletedRow: number
): FunctionExecutionRequest | null {
  const startCell = shiftRefForRowDeletion(request.startCell, deletedRow);
  const endCell = shiftRefForRowDeletion(request.endCell, deletedRow);
  const resultCell = request.resultCell
    ? shiftRefForRowDeletion(request.resultCell, deletedRow)
    : undefined;

  if (!startCell || !endCell) return null;
  if (request.resultCell && !resultCell) return null;

  return {
    ...request,
    startCell,
    endCell,
    resultCell: resultCell??undefined,
  };
}

function shiftRequestForColDeletion(
  request: FunctionExecutionRequest,
  deletedCol: number
): FunctionExecutionRequest | null {
  const startCell = shiftRefForColDeletion(request.startCell, deletedCol);
  const endCell = shiftRefForColDeletion(request.endCell, deletedCol);
  const resultCell = request.resultCell
    ? shiftRefForColDeletion(request.resultCell, deletedCol)
    : undefined;

  if (!startCell || !endCell) return null;
  if (request.resultCell && !resultCell) return null;

  return {
    ...request,
    startCell,
    endCell,
    resultCell: resultCell??undefined,
  };
}

function updateFormulasForRowDeletion(formulas: FormulaMap, deletedRow: number): FormulaMap {
  const next: FormulaMap = {};

  for (const [key, request] of Object.entries(formulas)) {
    const resultRef = getCellRefFromKey(key);
    if (!resultRef) continue;
    if (resultRef.row === deletedRow) continue;

    const shiftedRequest = shiftRequestForRowDeletion(request, deletedRow);
    if (!shiftedRequest) continue;

    const newRow = resultRef.row > deletedRow ? resultRef.row - 1 : resultRef.row;
    const newKey = `${newRow},${resultRef.col}`;
    next[newKey] = shiftedRequest;
  }

  return next;
}

function updateFormulasForColDeletion(formulas: FormulaMap, deletedCol: number): FormulaMap {
  const next: FormulaMap = {};

  for (const [key, request] of Object.entries(formulas)) {
    const resultRef = getCellRefFromKey(key);
    if (!resultRef) continue;
    if (resultRef.col === deletedCol) continue;

    const shiftedRequest = shiftRequestForColDeletion(request, deletedCol);
    if (!shiftedRequest) continue;

    const newCol = resultRef.col > deletedCol ? resultRef.col - 1 : resultRef.col;
    const newKey = `${resultRef.row},${newCol}`;
    next[newKey] = shiftedRequest;
  }

  return next;
}

function applyOperationalFormulas(baseData: string[][], formulas: FormulaMap): string[][] {
  let next = cloneGrid(baseData);
  const formulaEntries = Object.entries(formulas);

  for (let i = 0; i < formulaEntries.length; i++) {
    const [cellKey, request] = formulaEntries[i];
    const result = runTableFunction(next, request);
    if (result.ok && result.nextData) {
      next = result.nextData;
    } else {
      const [rowStr, colStr] = cellKey.split(",");
      const row = Number(rowStr);
      const col = Number(colStr);

      if (
        Number.isInteger(row) &&
        Number.isInteger(col) &&
        row >= 0 &&
        col >= 0 &&
        row < next.length &&
        col < (next[0]?.length ?? 0)
      ) {
        next[row][col] = "ERROR";
      }
    }
  }

  return next;
}

function resizeGrid(prev: string[][], nextRows: number, nextCols: number): string[][] 
{
  const next = createGrid(nextRows, nextCols, "");
  for (let r = 0; r < Math.min(prev.length, nextRows); r++) {
    for (let c = 0; c < Math.min(prev[r].length, nextCols); c++) {
      next[r][c] = prev[r][c];
    }
  }
  return next;
}

function parseCsv(csvText: string): string[][] {
  if (csvText.length === 0) return [[]];

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (char === "\"") {
      if (inQuotes && nextChar === "\"") {
        currentCell += "\"";
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (!inQuotes && char === ",") {
      currentRow.push(currentCell);
      currentCell = "";
      continue;
    }

    if (!inQuotes && (char === "\n" || char === "\r")) {
      if (char === "\r" && nextChar === "\n") {
        i++;
      }
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = "";
      continue;
    }

    currentCell += char;
  }

  currentRow.push(currentCell);
  rows.push(currentRow);

  const hasOnlySingleTrailingEmptyRow =
    rows.length > 1 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === "";
  if (hasOnlySingleTrailingEmptyRow) {
    rows.pop();
  }

  return rows.length > 0 ? rows : [[]];
}

function getColumnLabel(index: number): string {
  let n = index + 1;
  let label = "";

  while (n > 0) {
    const rem = (n - 1) % 26;
    label = String.fromCharCode(65 + rem) + label;
    n = Math.floor((n - 1) / 26);
  }

  return label;
}

export default function Table({
  defaultRows = 22,
  defaultCols = 9,
  onApiReady,
  onHeaderSelectionChange,
  onActiveCellChange,
}: TableProperties) {
  const [rows, setRows] = useState(defaultRows);
  const [cols, setCols] = useState(defaultCols);
  const [data, setData] = useState<string[][]>(() => createGrid(defaultRows, defaultCols));
  const [formulas, setFormulas] = useState<FormulaMap>({});
  const [activeCell, setActiveCell] = useState<CellCoord | null>(null);
  const [firstRowHeaderBold, setFirstRowHeaderBold] = useState(false);
  const [firstColHeaderBold, setFirstColHeaderBold] = useState(false);
  const [headerSelection, setHeaderSelection] = useState<HeaderSelection>({
    rowIndex: null,
    colIndex: null,
  });
  const inputRefs = useRef<(HTMLInputElement | null)[][]>([]);

  const columnWidths = useMemo(() => {
    return Array.from({ length: cols }, (_, c) => {
      const headerLabel = getColumnLabel(c);
      let maxWidth = Math.ceil(
        measureTextWidth(headerLabel, `700 12px ${TABLE_FONT_FAMILY}`) + 24
      );

      for (let r = 0; r < rows; r++) {
        const value = data[r]?.[c] ?? "";
        const isBoldCell = (firstRowHeaderBold && r === 0) || (firstColHeaderBold && c === 0);
        const width = estimateCellWidth(value, isBoldCell ? 700 : 400);
        if (width > maxWidth) {
          maxWidth = width;
        }
      }

      return Math.max(64, maxWidth);
    });
  }, [cols, data, firstColHeaderBold, firstRowHeaderBold, rows]);

  const api: TableApi = useMemo(
    () => ({
        addRows: (count: number) => {
            const safeCount = Math.max(0, count);
            const nextRows = Math.max(1, rows + safeCount);
            setRows(nextRows);
            setData((prev) => resizeGrid(prev, nextRows, cols));
        },
        addCols: (count: number) => {
            const nextCols = Math.max(1, cols + Math.max(0, count));
            setCols(nextCols);
            setData((prev) => resizeGrid(prev, rows, nextCols));
        },

        removeRows: (count: number) => {
            if (headerSelection.rowIndex !== null && rows > 1) {
              const rowToDelete = headerSelection.rowIndex;
              setRows((prev) => Math.max(1, prev - 1));
              setData((prev) => deleteRowAt(prev, rowToDelete));
              setFormulas((prev) => updateFormulasForRowDeletion(prev, rowToDelete));
              setHeaderSelection({ rowIndex: null, colIndex: null });
              return;
            }

            const safeCount = Math.max(0, count);
            const nextRows = Math.max(1, rows - safeCount);
            setRows(nextRows);
            setData((prev) => resizeGrid(prev, nextRows, cols));
        },
        removeCols: (count: number) => {
            if (headerSelection.colIndex !== null && cols > 1) {
              const colToDelete = headerSelection.colIndex;
              setCols((prev) => Math.max(1, prev - 1));
              setData((prev) => deleteColAt(prev, colToDelete));
              setFormulas((prev) => updateFormulasForColDeletion(prev, colToDelete));
              setHeaderSelection({ rowIndex: null, colIndex: null });
              return;
            }

            const safeCount = Math.max(0, count);
            const nextCols = Math.max(1, cols - safeCount);
            setCols(nextCols);
            setData((prev) => resizeGrid(prev, rows, nextCols));
        },

        clearSelectedCell: () => {
            if (!activeCell) return false;

            const key = `${activeCell.row},${activeCell.col}`;
            setData((prev) => {
              const next = cloneGrid(prev);
              if (
                activeCell.row >= 0 &&
                activeCell.row < next.length &&
                activeCell.col >= 0 &&
                activeCell.col < (next[0]?.length ?? 0)
              ) {
                next[activeCell.row][activeCell.col] = "";
              }
              return next;
            });

            setFormulas((prev) => {
              if (!(key in prev)) return prev;
              const next = { ...prev };
              delete next[key];
              return next;
            });

            return true;
        },

        sortBySelectedCol: () => {
            if (headerSelection.colIndex === null) return false;

            const selectedCol = headerSelection.colIndex;
            const sortedRowIndexes = Array.from({ length: rows }, (_, idx) => idx).sort((a, b) =>
              compareCellValues(data[a]?.[selectedCol] ?? "", data[b]?.[selectedCol] ?? "")
            );

            setData((prev) => sortedRowIndexes.map((rowIndex) => [...(prev[rowIndex] ?? [])]));
            setFormulas({});
            setActiveCell(null);
            setHeaderSelection({ rowIndex: null, colIndex: selectedCol });
            return true;
        },

        sortBySelectedRow: () => {
            if (headerSelection.rowIndex === null) return false;

            const selectedRow = headerSelection.rowIndex;
            const sortedColIndexes = Array.from({ length: cols }, (_, idx) => idx).sort((a, b) =>
              compareCellValues(data[selectedRow]?.[a] ?? "", data[selectedRow]?.[b] ?? "")
            );

            setData((prev) =>
              prev.map((row) => sortedColIndexes.map((colIndex) => row[colIndex] ?? ""))
            );
            setFormulas({});
            setActiveCell(null);
            setHeaderSelection({ rowIndex: selectedRow, colIndex: null });
            return true;
        },
        
        importCsvText: (csvText: string) => {
            const parsed = parseCsv(csvText);
            const parsedRows = parsed.length;
            const parsedCols = Math.max(...parsed.map((r) => r.length), 1);
            
            setRows(parsedRows);
            setCols(parsedCols);
            
            const next = createGrid(parsedRows, parsedCols, "");
            for (let r = 0; r < parsedRows; r++) {
              for (let c = 0; c < parsedCols; c++) {
                next[r][c] = parsed[r][c] ?? "";
              }
            }
            setFormulas({});
            setData(next);
        },

        createBlankTable: (rowCount: number, colCount: number) => {
            const nextRows = Math.max(1, Math.floor(rowCount));
            const nextCols = Math.max(1, Math.floor(colCount));
            setRows(nextRows);
            setCols(nextCols);
            setFormulas({});
            setHeaderSelection({ rowIndex: null, colIndex: null });
            setActiveCell(null);
            setData(createGrid(nextRows, nextCols, ""));
        },
      
        getData: () => data,

        clearAllCells: () => {
            setFormulas({});
            setData(createGrid(rows, cols, "")); // keep current size, clear values only
        },

        runFunction: (request: FunctionExecutionRequest) => {
          const operationResult = runTableFunction(data, request);
          if (!operationResult.ok || !operationResult.nextData) {
            return {
              ok: false,
              error: operationResult.error ?? "Could not run the selected function.",
            };
          }

          setData(operationResult.nextData);

          if (request.selectedType === "operational" && request.resultCell) {
            const cellKey = getCellKeyFromRef(request.resultCell);
            if (cellKey) {
              setFormulas((prev) => ({ ...prev, [cellKey]: request }));
            }
          }

          return { ok: true };
        },

        setFirstRowHeaderBold: (enabled: boolean) => {
          setFirstRowHeaderBold(enabled);
        },

        setFirstColHeaderBold: (enabled: boolean) => {
          setFirstColHeaderBold(enabled);
        },
    }),
    [rows, cols, data, headerSelection]
  );

  useEffect(() => {
    onApiReady?.(api);
  }, [api, onApiReady]);

  useEffect(() => {
    onHeaderSelectionChange?.(headerSelection);
  }, [headerSelection, onHeaderSelectionChange]);

  useEffect(() => {
    onActiveCellChange?.(activeCell);
  }, [activeCell, onActiveCellChange]);

  useEffect(() => {
    if (Object.keys(formulas).length === 0) return;

    const recalculated = applyOperationalFormulas(data, formulas);
    if (!gridsEqual(data, recalculated)) {
      setData(recalculated);
    }
  }, [data, formulas]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Delete") return;

      const { rowIndex, colIndex } = headerSelection;
      if (rowIndex === null && colIndex === null) return;

      event.preventDefault();

      setData((prev) => {
        const next = cloneGrid(prev);

        if (rowIndex !== null && rowIndex < next.length) {
          for (let c = 0; c < next[rowIndex].length; c++) {
            next[rowIndex][c] = "";
          }
        } else if (colIndex !== null) {
          for (let r = 0; r < next.length; r++) {
            if (colIndex < next[r].length) {
              next[r][colIndex] = "";
            }
          }
        }

        return next;
      });
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [headerSelection]);

  const handleCellChange = (r: number, c: number, value: string) => {
    setData((prev) => {
        const next = prev.map((row) => [...row]);
        next[r][c] = value;
        return next;
    });
  };

  const focusCell = (coord: CellCoord) => {
    inputRefs.current[coord.row]?.[coord.col]?.focus();
    inputRefs.current[coord.row]?.[coord.col]?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    current: CellCoord
  ) => {
    if (!isArrowKey(e.key)) return;

    e.preventDefault();

    const next = getNextCellFromKey(e.key, current, rows, cols);

    setActiveCell(next);
    setHeaderSelection({ rowIndex: null, colIndex: null });
    focusCell(next);
  };

    return (
    <section className="table-shell table-shell--scroll">
      <table className="table-grid">
        <colgroup>
          <col style={{ width: "44px" }} />
          {columnWidths.map((width, c) => (
            <col key={`col-width-${c}`} style={{ width: `${width}px`, minWidth: `${width}px` }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th className="corner-header" />
            {Array.from({ length: cols }).map((_, c) => (
              <th
                key={`col-${c}`}
                className={`col-header ${headerSelection.colIndex === c ? "header-selected" : ""}`}
                onClick={() => {
                  setHeaderSelection({ rowIndex: null, colIndex: c });
                  setActiveCell(null);
                }}
              >
                {getColumnLabel(c)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            <tr key={r}>
              <th
                className={`row-header ${headerSelection.rowIndex === r ? "header-selected" : ""}`}
                onClick={() => {
                  setHeaderSelection({ rowIndex: r, colIndex: null });
                  setActiveCell(null);
                }}
              >
                {r + 1}
              </th>
              {Array.from({ length: cols }).map((__, c) => (
                <td
                  key={`${r}-${c}`}
                  className={[
                    headerSelection.rowIndex === r || headerSelection.colIndex === c
                      ? "header-range-selected"
                      : "",
                    firstRowHeaderBold && r === 0 ? "first-row-bold" : "",
                    firstColHeaderBold && c === 0 ? "first-col-bold" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <input
                    className="cell-input"
                    ref={(el) => {
                      if (!inputRefs.current[r]) inputRefs.current[r] = [];
                      inputRefs.current[r][c] = el;
                    }}
                    value={data[r]?.[c] ?? ""}
                    onChange={(e) => handleCellChange(r, c, e.target.value)}
                    onKeyDown={(e) => handleCellKeyDown(e, { row: r, col: c })}
                    onFocus={() => {
                      setActiveCell({ row: r, col: c });
                      setHeaderSelection({ rowIndex: null, colIndex: null });
                    }}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );

}
