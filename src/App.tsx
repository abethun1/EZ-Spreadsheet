import { useState } from "react";

import TopNavBar from './components/navbar'
import Sidebar from "./components/sidebar";
import Table, {type TableApi} from "./components/table";
import {
  type FunctionExecutionRequest,
  type FunctionExecutionResult,
} from "./components/functions";

import './App.css'
import "./styles/app.css";

function escapeCsvCell(cell: string): string {
  const normalized = cell.replace(/\r?\n/g, "\n");
  const escaped = normalized.replace(/"/g, "\"\"");
  const needsQuotes = /[",\n\r]/.test(normalized);
  return needsQuotes ? `"${escaped}"` : escaped;
}

function toCsvText(data: string[][]): string {
  return data.map((row) => row.map((cell) => escapeCsvCell(cell ?? "")).join(",")).join("\r\n");
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function toPrintableTableHtml(data: string[][]): string {
  const rows = data
    .map(
      (row) =>
        `<tr>${row.map((cell) => `<td>${escapeHtml(cell ?? "")}</td>`).join("")}</tr>`
    )
    .join("");

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Spreadsheet Table</title>
    <style>
      body { font-family: Arial, sans-serif; margin: 16px; }
      h1 { font-size: 18px; margin: 0 0 12px 0; }
      table { border-collapse: collapse; width: 100%; table-layout: fixed; }
      td { border: 1px solid #cbd5e1; padding: 6px 8px; font-size: 12px; word-break: break-word; }
      @media print {
        body { margin: 8px; }
        h1 { margin-bottom: 8px; }
      }
    </style>
  </head>
  <body>
    <h1>Spreadsheet Export</h1>
    <table>
      <tbody>${rows}</tbody>
    </table>
  </body>
</html>`;
}

export default function App() {
  const [tableApi, setTableApi] = useState<TableApi | null>(null);
  const [selectedRowIndex, setSelectedRowIndex] = useState<number | null>(null);
  const [selectedColIndex, setSelectedColIndex] = useState<number | null>(null);
  const [hasSelectedCell, setHasSelectedCell] = useState(false);
  
  const handleClearTableClick = () => {
    tableApi?.clearAllCells();
  };

  const handleAddRowClick = () => {
    tableApi?.addRows(1);
  }

   const handleAddColClick = () => {
    tableApi?.addCols(1);
  }

   const handleRemoveRowClick = () => {
    tableApi?.removeRows(1);
  }

   const handleRemoveColClick = () => {
    tableApi?.removeCols(1);
  }

  const handleImportCsvText = (csvText : string) => {
    tableApi?.importCsvText(csvText);
  };

  const handleCreateBlankTable = (rows: number, cols: number) => {
    tableApi?.createBlankTable(rows, cols);
  };

  const handleRunFunction = (
    request: FunctionExecutionRequest
  ): FunctionExecutionResult => {
    if (!tableApi) {
      return { ok: false, error: "Table is not ready yet. Try again." };
    }

    return tableApi.runFunction(request);
  };

  const handleSetFirstRowHeaderBold = (enabled: boolean) => {
    tableApi?.setFirstRowHeaderBold(enabled);
  };

  const handleSetFirstColHeaderBold = (enabled: boolean) => {
    tableApi?.setFirstColHeaderBold(enabled);
  };

  const handleSortBySelectedCol = () => {
    tableApi?.sortBySelectedCol();
  };

  const handleSortBySelectedRow = () => {
    tableApi?.sortBySelectedRow();
  };

  const handleClearSelectedCell = () => {
    tableApi?.clearSelectedCell();
  };

  const handlePrintTable = () => {
    const data = tableApi?.getData();
    if (!data || data.length === 0) return;

    const html = toPrintableTableHtml(data);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const printWindow = window.open(url, "_blank");
    if (!printWindow) return;

    const triggerPrint = () => {
      printWindow.focus();
      printWindow.print();
    };

    printWindow.addEventListener("load", () => {
      triggerPrint();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    });
  };

  const handleSaveCsv = () => {
    const data = tableApi?.getData();
    if (!data || data.length === 0) return;

    const csvText = toCsvText(data);
    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateSuffix = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = `spreadsheet-${dateSuffix}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app">
      <TopNavBar onPrintTable={handlePrintTable} onSaveCsv={handleSaveCsv} />

      <div className="app-body">
        <Sidebar
          onClearTableClick={handleClearTableClick}
          onAddRowClick={handleAddRowClick}
          onAddColClick={handleAddColClick} 
          onRemoveRowClick={handleRemoveRowClick} 
          onRemoveColClick={handleRemoveColClick}  
          onImportCsvText={handleImportCsvText}
          onCreateBlankTable={handleCreateBlankTable}
          onRunFunction={handleRunFunction}
          onSetFirstRowHeaderBold={handleSetFirstRowHeaderBold}
          onSetFirstColHeaderBold={handleSetFirstColHeaderBold}
          onSortBySelectedCol={handleSortBySelectedCol}
          onSortBySelectedRow={handleSortBySelectedRow}
          onClearSelectedCellClick={handleClearSelectedCell}
          isRowSelected={selectedRowIndex !== null}
          isColSelected={selectedColIndex !== null}
          isCellSelected={hasSelectedCell}
        />

        <main className="app-main">
          <Table
            onApiReady={setTableApi}
            onHeaderSelectionChange={(selection) => {
              setSelectedRowIndex(selection.rowIndex);
              setSelectedColIndex(selection.colIndex);
            }}
            onActiveCellChange={(cell) => {
              setHasSelectedCell(cell !== null);
            }}
          />
        </main>
      </div>
    </div>
  );
}
