export type FunctionAction =
  | "sort accending"
  | "sort decending"
  | "add"
  | "subtract"
  | "multiply"
  | "divide"
  | "average";

export type FunctionType = "organizational" | "operational";
export type EvaluationMode = "row-only" | "column-only" | "entire-range" | "pair-only";

export type FunctionExecutionRequest = {
  selectedType: FunctionType;
  selectedAction: FunctionAction;
  startCell: string;
  endCell: string;
  resultCell?: string;
  evaluationMode: EvaluationMode;
};

export type FunctionExecutionResult = {
  ok: boolean;
  error?: string;
  nextData?: string[][];
};

type CellRef = { row: number; col: number };
type DataType = "number" | "string";

function cloneGrid(grid: string[][]): string[][] {
  return grid.map((row) => [...row]);
}

function columnLabelToIndex(label: string): number {
  let result = 0;
  for (const ch of label.toUpperCase()) {
    result = result * 26 + (ch.charCodeAt(0) - 64);
  }
  return result - 1;
}

function parseCellRef(cell: string): CellRef | null {
  const trimmed = cell.trim().toUpperCase();
  const match = /^([A-Z]+)([1-9]\d*)$/.exec(trimmed);
  if (!match) return null;

  const col = columnLabelToIndex(match[1]);
  const row = Number(match[2]) - 1;
  return { row, col };
}

function isInBounds(ref: CellRef, data: string[][]): boolean {
  const rows = data.length;
  const cols = rows > 0 ? data[0].length : 0;
  return ref.row >= 0 && ref.row < rows && ref.col >= 0 && ref.col < cols;
}

function isNumericValue(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === "") return false;
  return /^[-+]?(\d+(\.\d+)?|\.\d+)$/.test(trimmed);
}

function detectDataType(values: string[]): DataType | "mixed" {
  let seenNumber = false;
  let seenString = false;

  for (const value of values) {
    if (isNumericValue(value)) {
      seenNumber = true;
    } else {
      seenString = true;
    }

    if (seenNumber && seenString) return "mixed";
  }

  return seenNumber ? "number" : "string";
}

function getCoordsInRange(
  start: CellRef,
  end: CellRef,
  mode: EvaluationMode
): CellRef[] {
  if (mode === "pair-only") {
    if (start.row === end.row && start.col === end.col) {
      return [{ row: start.row, col: start.col }];
    }

    return [
      { row: start.row, col: start.col },
      { row: end.row, col: end.col },
    ];
  }

  const minRow = Math.min(start.row, end.row);
  const maxRow = Math.max(start.row, end.row);
  const minCol = Math.min(start.col, end.col);
  const maxCol = Math.max(start.col, end.col);
  const coords: CellRef[] = [];

  if (mode === "column-only") {
    for (let c = minCol; c <= maxCol; c++) {
      for (let r = minRow; r <= maxRow; r++) {
        coords.push({ row: r, col: c });
      }
    }
    return coords;
  }

  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      coords.push({ row: r, col: c });
    }
  }
  return coords;
}

function sortValues(values: string[], asc: boolean, type: DataType): string[] {
  const sorted = [...values];

  sorted.sort((a, b) => {
    if (type === "number") {
      return Number(a) - Number(b);
    }
    return a.localeCompare(b);
  });

  if (!asc) sorted.reverse();
  return sorted;
}

function runOrganizational(
  data: string[][],
  request: FunctionExecutionRequest,
  coords: CellRef[],
  values: string[],
  dataType: DataType
): FunctionExecutionResult {
  if (request.selectedAction !== "sort accending" && request.selectedAction !== "sort decending") {
    return {
      ok: false,
      error: "Selected function is not supported for organizational mode.",
    };
  }

  const asc = request.selectedAction === "sort accending";
  const sorted = sortValues(values, asc, dataType);
  const next = cloneGrid(data);

  coords.forEach((coord, idx) => {
    next[coord.row][coord.col] = sorted[idx] ?? "";
  });

  return { ok: true, nextData: next };
}

function runOperational(
  data: string[][],
  request: FunctionExecutionRequest,
  values: string[]
): FunctionExecutionResult {
  if (
    request.selectedAction !== "add" &&
    request.selectedAction !== "subtract" &&
    request.selectedAction !== "multiply" &&
    request.selectedAction !== "divide" &&
    request.selectedAction !== "average"
  ) {
    return {
      ok: false,
      error: "Selected function is not implemented yet. Use Add, Subtract, Multiply, Divide, or Average.",
    };
  }

  if (!request.resultCell?.trim()) {
    return { ok: false, error: "Result cell is required for operational functions." };
  }

  if (detectDataType(values) !== "number") {
    return {
      ok: false,
      error: "Operational functions require numeric cells only in the selected range.",
    };
  }

  const nums = values.map((v) => Number(v));
  let result = nums[0] ?? 0;

  if (request.selectedAction === "add") {
    result = nums.reduce((acc, n) => acc + n, 0);
  } 
  else if (request.selectedAction === "subtract") {
    result = nums.slice(1).reduce((acc, n) => acc - n, nums[0] ?? 0);
  }
  else if (request.selectedAction === "multiply") {
    result = nums.reduce((acc, n) => acc * n, 1);
  } 
  else if (request.selectedAction === "divide") {
    for (let i = 1; i < nums.length; i++) {
      const divisor = nums[i];
      if (divisor === 0) {
        return { ok: false, error: "Cannot divide by zero in the selected range." };
      }
      result /= divisor;
    }
  }
  else if (request.selectedAction === "average") {
    result = nums.reduce((acc, n) => acc + n, 0) / nums.length;
  }

  const resultRef = parseCellRef(request.resultCell);
  if (!resultRef) {
    return { ok: false, error: "Result cell must be a valid reference like C4." };
  }
  if (!isInBounds(resultRef, data)) {
    return { ok: false, error: "Result cell is outside the current table bounds." };
  }

  const next = cloneGrid(data);
  next[resultRef.row][resultRef.col] = String(result);
  return { ok: true, nextData: next };
}

export function runTableFunction(
  data: string[][],
  request: FunctionExecutionRequest
): FunctionExecutionResult {
  if (!request.selectedAction) {
    return { ok: false, error: "Please select a function before submitting." };
  }

  const startRef = parseCellRef(request.startCell);
  const endRef = parseCellRef(request.endCell);
  if (!startRef || !endRef) {
    return {
      ok: false,
      error: "Start Cell and End Cell must be valid references like A1 or Z32.",
    };
  }
  if (!isInBounds(startRef, data) || !isInBounds(endRef, data)) {
    return {
      ok: false,
      error: "Cell range is outside the current table. Adjust range or table size.",
    };
  }

  const coords = getCoordsInRange(startRef, endRef, request.evaluationMode);
  if (coords.length === 0) {
    return { ok: false, error: "Selected range is empty." };
  }

  const values = coords.map((coord) => data[coord.row][coord.col] ?? "");
  const dataType = detectDataType(values);
  if (dataType === "mixed") {
    return {
      ok: false,
      error:
        "Range has mismatched data types. Use all numbers or all strings in the selected cells.",
    };
  }

  if (request.selectedType === "organizational") {
    return runOrganizational(data, request, coords, values, dataType);
  }

  return runOperational(data, request, values);
}
