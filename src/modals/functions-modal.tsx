import "../styles/modal.css";
import "../styles/functions.css";
import { useMemo, useState } from "react";
import {
  type FunctionAction,
  type FunctionType,
  type EvaluationMode,
  type FunctionExecutionRequest,
  type FunctionExecutionResult,
} from "../components/functions";

interface FunctionsModalProps {
  isOpen: boolean;
  onSubmit: (request: FunctionExecutionRequest) => FunctionExecutionResult;
  onCancel: () => void;
}

interface FunctionItem {
  id: number;
  label: string;
  action: FunctionAction;
  type: FunctionType;
}

const functions: FunctionItem[] = [
  { id: 1, label: "Sort Accending Order", action: "sort accending", type: "organizational" },
  { id: 2, label: "Sort Decending Order", action: "sort decending", type: "organizational" },
  { id: 3, label: "Add", action: "add", type: "operational" },
  { id: 4, label: "Subtract", action: "subtract", type: "operational" },
  { id: 5, label: "Multiply", action: "multiply", type: "operational" },
  { id: 6, label: "Divide", action: "divide", type: "operational" },
  { id: 7, label: "Average", action: "average", type: "operational" },
];

export default function FunctionsModal({
  isOpen,
  onSubmit,
  onCancel,
}: FunctionsModalProps) {
  const [selectedType, setSelectedType] = useState<FunctionType | null>(null);
  const [startCell, setStartCell] = useState("");
  const [endCell, setEndCell] = useState("");
  const [resultCell, setResultCell] = useState("");
  const [evaluateByRow, setEvaluateByRow] = useState(false);
  const [evaluateByColumn, setEvaluateByColumn] = useState(false);
  const [selectedAction, setSelectedAction] = useState<FunctionAction | null>(null);
  const [submitError, setSubmitError] = useState("");

  const visibleFunctions = useMemo(
    () => functions.filter((func) => func.type === selectedType),
    [selectedType]
  );

  const resetModalState = () => {
    setSelectedType(null);
    setStartCell("");
    setEndCell("");
    setResultCell("");
    setEvaluateByRow(false);
    setEvaluateByColumn(false);
    setSelectedAction(null);
    setSubmitError("");
  };

  const handleClose = () => {
    resetModalState();
    onCancel();
  };

  const handleSelectType = (type: FunctionType) => {
    setSelectedType(type);
    setSubmitError("");
  };

  const handleBack = () => {
    setSelectedType(null);
    setSelectedAction(null);
    setStartCell("");
    setEndCell("");
    setResultCell("");
    setEvaluateByRow(false);
    setEvaluateByColumn(false);
    setSubmitError("");
  };

  const handleSubmit = () => {
    if (!selectedType || !selectedAction) {
      setSubmitError("Select a function type and action before submitting.");
      return;
    }

    const evaluationMode: EvaluationMode = evaluateByRow
      ? "row-only"
      : evaluateByColumn
        ? "column-only"
        : "entire-range";

    const request: FunctionExecutionRequest = {
      selectedType,
      selectedAction,
      startCell,
      endCell,
      resultCell: selectedType === "operational" ? resultCell : undefined,
      evaluationMode,
    };

    const result = onSubmit(request);
    if (!result.ok) {
      setSubmitError(result.error ?? "Could not run function. Please adjust your range.");
      return;
    }

    resetModalState();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={handleClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        {selectedType === null ? (
          <>
            <h2 className="modal-title">Table Functions</h2>
            <hr />
            <p className="modal-text">
              Choose a function category to continue.
            </p>
            <div className="function-category-actions">
              <button
                className="modal-btn create function-category-btn"
                onClick={() => handleSelectType("organizational")}
              >
                Organizational
              </button>
              <button
                className="modal-btn import function-category-btn"
                onClick={() => handleSelectType("operational")}
              >
                Operational
              </button>
            </div>
            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={handleClose}>
                Cancel
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 className="modal-title">
              {selectedType === "organizational"
                ? "Organizational Functions"
                : "Operational Functions"}
            </h2>
            <hr />
            <p className="modal-text">
              Enter your cell range and select a function.
            </p>
            {submitError ? <p className="function-submit-error">{submitError}</p> : null}

            <div className="function-inputs">
              <label className="function-input-label">
                Start Cell
                <input
                  className="function-input"
                  placeholder="Type a cell reference, e.g. A1"
                  value={startCell}
                  onChange={(e) => setStartCell(e.target.value)}
                />
              </label>
              <label className="function-input-label">
                End Cell
                <input
                  className="function-input"
                  placeholder="Type a cell reference, e.g. A2"
                  value={endCell}
                  onChange={(e) => setEndCell(e.target.value)}
                />
              </label>
              <div className="function-eval-mode">
                <span className="function-eval-title">Evaluate By</span>
                <label className="function-eval-option">
                  <input
                    type="checkbox"
                    checked={evaluateByRow}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setEvaluateByRow(checked);
                      if (checked) setEvaluateByColumn(false);
                    }}
                  />
                  Row Only
                </label>
                <label className="function-eval-option">
                  <input
                    type="checkbox"
                    checked={evaluateByColumn}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setEvaluateByColumn(checked);
                      if (checked) setEvaluateByRow(false);
                    }}
                  />
                  Column Only
                </label>
              </div>
              <p className="function-eval-hint">
                Leave both unchecked to evaluate the entire range.
              </p>
              {selectedType === "operational" ? (
                <label className="function-input-label">
                  Result Cell
                  <input
                    className="function-input"
                    placeholder="Type a cell reference, e.g. A3"
                    value={resultCell}
                    onChange={(e) => setResultCell(e.target.value)}
                  />
                </label>
              ) : null}
            </div>

            <div className="functions-list-container">
              <ul className="functions-list">
                {visibleFunctions.map((func) => (
                  <li className="functions-list-item" key={func.id}>
                    <button
                      className={`function-btn ${selectedAction === func.action ? "selected" : ""}`}
                      onClick={() => setSelectedAction(func.action)}
                    >
                      {func.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={handleBack}>
                Back
              </button>
              <div className="modal-right-actions">
                <button className="modal-btn cancel" onClick={handleClose}>
                  Cancel
                </button>
                <button className="modal-btn create" onClick={handleSubmit}>
                  Submit
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
