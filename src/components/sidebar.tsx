import { useState, useRef } from "react";
import "../styles/sidebar.css";
import CreateTableModal from "../modals/create-table-modal";
import TableDimensionsModal from "../modals/table-dimensions-modal";
import FunctionsModal from "../modals/functions-modal";
import ConfirmationModal from "../modals/confirmation-modal";
import {
  type FunctionAction,
  type FunctionExecutionRequest,
  type FunctionExecutionResult,
} from "./functions";


type SidebarAction =
  | "create-table"
  | "table-functions"
  | "add-row"
  | "add-col"
  | "remove-row"
  | "remove-col"
  | "clear-cell"
  | "clear-table";

interface SidebarItem
{
    id: number;
    label: string;
    action: SidebarAction
}

type SidebarProperties = {
    onClearTableClick?: () => void;
    onAddRowClick?: () => void;
    onAddColClick?: () => void;
    onRemoveRowClick?: () => void;
    onRemoveColClick?: () => void;
    onImportCsvText?: (csvText: string) => void;
    onCreateBlankTable?: (rows: number, cols: number) => void;
    onRunFunction?: (request: FunctionExecutionRequest) => FunctionExecutionResult;
    onSetFirstRowHeaderBold?: (enabled: boolean) => void;
    onSetFirstColHeaderBold?: (enabled: boolean) => void;
    onSortBySelectedCol?: () => void;
    onSortBySelectedRow?: () => void;
    onClearSelectedCellClick?: () => void;
    isRowSelected?: boolean;
    isColSelected?: boolean;
    isCellSelected?: boolean;
};

const items: SidebarItem[] = [
    {id: 1, label: "Create New Table", action: "create-table"},
    {id: 2, label: "Table  Forumlas", action: "table-functions"},
    {id: 3, label: "Add Row", action: "add-row"},
    {id: 4, label: "Add Column", action: "add-col"},
    {id: 5, label: "Remove Row", action: "remove-row"},
    {id: 6, label: "Remove Column", action: "remove-col"},
    {id: 7, label: "Clear Cell", action: "clear-cell"},
    {id: 8, label: "Clear Table", action: "clear-table"},
];

export default function SideBar({
    onClearTableClick,
    onAddRowClick,
    onAddColClick,
    onRemoveRowClick,
    onRemoveColClick,
    onImportCsvText,
    onCreateBlankTable,
    onRunFunction,
    onSetFirstRowHeaderBold,
    onSetFirstColHeaderBold,
    onSortBySelectedCol,
    onSortBySelectedRow,
    onClearSelectedCellClick,
    isRowSelected = false,
    isColSelected = false,
    isCellSelected = false,
}: SidebarProperties)
{
    //Check if modals are open or not
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isDimensionsModalOpen, setIsDimensionsModalOpen] = useState(false);
    const [isFunctionsOpen, setIsFunctionsOpen] = useState(false);
    const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
    const [confirmTitle, setConfirmTitle] = useState("");
    const [confirmText, setConfirmText] = useState("");
    const [confirmAction, setConfirmAction] = useState<null | (() => void)>(null);
    const [quickRowHeaderEnabled, setQuickRowHeaderEnabled] = useState(false);
    const [quickColHeaderEnabled, setQuickColHeaderEnabled] = useState(false);
    const [quickStartCell, setQuickStartCell] = useState("");
    const [quickEndCell, setQuickEndCell] = useState("");
    const [quickResultCell, setQuickResultCell] = useState("");
    const [quickError, setQuickError] = useState("");
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const handleClick = (action: SidebarAction) =>{
        switch(action)
        {
            case "create-table":
                setIsCreateModalOpen(true);
                return;
            case "table-functions":
                setIsFunctionsOpen(true);
                return;
            case "add-row":
                onAddRowClick?.();
                return;
            case "add-col":
                onAddColClick?.();
                return;
            case "remove-row":
                onRemoveRowClick?.();
                return;
            case "remove-col":
                onRemoveColClick?.();
                return;
            case "clear-cell":
                if (!isCellSelected) return;
                handleConfirmation(
                "Clear Cell",
                "Do you want to clear the selected cell?",
                () => onClearSelectedCellClick?.());
                return;
            case "clear-table":
                handleConfirmation(
                "Clear Table", 
                "Do you want to clear the table?", 
                ()=> onClearTableClick?.());
                return;
           default:
            return;
        }
    };

    const handleCreate = () => {
        setIsCreateModalOpen(false);
        setIsDimensionsModalOpen(true);
    };

    const handleImport = () => {
      fileInputRef.current?.click();
    };

    const handleFileSelected = async (
      e: React.ChangeEvent<HTMLInputElement>
    ) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const csvText = await file.text();
      onImportCsvText?.(csvText);  
      setIsCreateModalOpen(false);
      setIsDimensionsModalOpen(false);

      e.target.value = "";
    };

    const handleCancel = () => {
      setIsFunctionsOpen(false);  
      setIsCreateModalOpen(false);
      setIsDimensionsModalOpen(false);
    };

    const handleDimensionsSubmit = (rows: number, cols: number) => {
      onCreateBlankTable?.(rows, cols);
      setIsDimensionsModalOpen(false);
    };

    const handleFunctionsSubmit = (
      request: FunctionExecutionRequest
    ): FunctionExecutionResult => {
      if (!onRunFunction) {
        return { ok: false, error: "Function engine is not connected yet." };
      }

      const result = onRunFunction(request);
      if (result.ok) {
        setIsFunctionsOpen(false);
      }

      return result;
    };

    const handleConfirmation = (
        title: string,
        text: string,
        action: () => void
    ) => {
        setConfirmTitle(title);
        setConfirmText(text);
        setConfirmAction(()=> action);
        setIsConfirmationOpen(true);
    }

    const handleConfirmSubmit = () => {
      confirmAction?.();
      setIsConfirmationOpen(false);
    };

    const handleConfirmCancel = () => {
      setIsConfirmationOpen(false);
    };

    const handleQuickHeaderToggle = (kind: "row" | "col", checked: boolean) => {
      if (kind === "row") {
        setQuickRowHeaderEnabled(checked);
        onSetFirstColHeaderBold?.(checked);
      } else {
        setQuickColHeaderEnabled(checked);
        onSetFirstRowHeaderBold?.(checked);
      }
    };

    const runQuickOperation = (action: FunctionAction) => {
      if (!onRunFunction) {
        setQuickError("Function engine is not connected.");
        return;
      }

      const request: FunctionExecutionRequest = {
        selectedType: "operational",
        selectedAction: action,
        startCell: quickStartCell,
        endCell: quickEndCell,
        resultCell: quickResultCell,
        evaluationMode: "pair-only",
      };

      const result = onRunFunction(request);
      if (!result.ok) {
        setQuickError(result.error ?? "Could not run quick function.");
        return;
      }

      setQuickError("");
    };

    return(
        <>
            <aside className="sidebar">
                <ul className="sidebar-list">
                    {items.map((item) => (
                        <li
                            key={item.id}
                            className={`sidebar-item ${
                              item.action === "clear-cell" && !isCellSelected ? "sidebar-item-disabled" : ""
                            }`}
                            onClick={() => handleClick(item.action)}
                        >
                            {item.label}
                        </li>
                    ))}
                </ul>

                <section className="quick-functions">
                    <h3 className="quick-functions-title">Quick Functions</h3>
                    <div className="quick-header-row">
                      <label className="quick-check">
                          <input
                            type="checkbox"
                            checked={quickColHeaderEnabled}
                            onChange={(e) => handleQuickHeaderToggle("col", e.target.checked)}
                          />
                          Column Headers
                      </label>
                      <button
                        className="quick-btn quick-sort-btn"
                        onClick={onSortBySelectedCol}
                        disabled={!isColSelected}
                      >
                        Sort By Column
                      </button>
                    </div>
                    <div className="quick-header-row">
                      <label className="quick-check">
                          <input
                            type="checkbox"
                            checked={quickRowHeaderEnabled}
                            onChange={(e) => handleQuickHeaderToggle("row", e.target.checked)}
                          />
                          Row Headers
                      </label>
                      <button
                        className="quick-btn quick-sort-btn"
                        onClick={onSortBySelectedRow}
                        disabled={!isRowSelected}
                      >
                        Sort By Row
                      </button>
                    </div>

                    <div className="quick-input-row">
                        <input
                          className="quick-input"
                          placeholder="Start eg. A1"
                          value={quickStartCell}
                          onChange={(e) => setQuickStartCell(e.target.value)}
                        />
                        <input
                          className="quick-input"
                          placeholder="End eg. A2"
                          value={quickEndCell}
                          onChange={(e) => setQuickEndCell(e.target.value)}
                        />
                        <input
                          className="quick-input"
                          placeholder="Result eg. A3"
                          value={quickResultCell}
                          onChange={(e) => setQuickResultCell(e.target.value)}
                        />
                    </div>

                    <div className="quick-actions">
                        <button className="quick-btn" onClick={() => runQuickOperation("add")}>
                          Add
                        </button>
                        <button className="quick-btn" onClick={() => runQuickOperation("subtract")}>
                          Subtract
                        </button>
                        <button className="quick-btn" onClick={() => runQuickOperation("multiply")}>
                          Multiply
                        </button>
                        <button className="quick-btn" onClick={() => runQuickOperation("divide")}>
                          Divide
                        </button>
                    </div>

                    {quickError ? <p className="quick-error">{quickError}</p> : null}
                </section>
            </aside>
                
            <CreateTableModal
                isOpen={isCreateModalOpen}
                onCreate={handleCreate}
                onImport={handleImport}
                onCancel={handleCancel}
            />

            <input
                ref={fileInputRef}
                type="file"
                accept=".csv, text/csv"
                style={{ display: "none" }}
                onChange={handleFileSelected}
            />

            <FunctionsModal
                isOpen={isFunctionsOpen}
                onSubmit={handleFunctionsSubmit}
                onCancel={handleCancel}
            />

            <TableDimensionsModal
                isOpen={isDimensionsModalOpen}
                onSubmit={handleDimensionsSubmit}
                onCancel={handleCancel}
            />

            <ConfirmationModal
                isOpen={isConfirmationOpen}
                title={confirmTitle}
                text={confirmText}
                onSubmit={handleConfirmSubmit}
                onCancel={handleConfirmCancel}
            />
        </>
    );
}
