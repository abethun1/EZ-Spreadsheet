import { useMemo, useState } from "react";
import "../styles/modal.css";

type TableDimensionsModalProps = {
  isOpen: boolean;
  onSubmit: (rows: number, cols: number) => void;
  onCancel: () => void;
};

function sanitizeNumberInput(value: string): string {
  return value.replace(/\D+/g, "");
}

export default function TableDimensionsModal({
  isOpen,
  onSubmit,
  onCancel,
}: TableDimensionsModalProps) {
  const [rows, setRows] = useState("");
  const [cols, setCols] = useState("");

  const canSubmit = useMemo(() => {
    const parsedRows = Number(rows);
    const parsedCols = Number(cols);

    return (
      rows.length > 0 &&
      cols.length > 0 &&
      Number.isInteger(parsedRows) &&
      Number.isInteger(parsedCols) &&
      parsedRows > 0 &&
      parsedCols > 0
    );
  }, [rows, cols]);

  const handleSubmit = () => {
    const parsedRows = Number(rows);
    const parsedCols = Number(cols);

    if (!canSubmit) return;
    onSubmit(parsedRows, parsedCols);
    setRows("");
    setCols("");
  };

  const handleCancel = () => {
    setRows("");
    setCols("");
    onCancel();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={handleCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">New Table Dimensions</h2>
        <hr />
        <p className="modal-text">Enter the number of rows and columns.</p>

        <div className="dimensions-grid">
          <label className="dimensions-label" htmlFor="table-rows-input">
            Rows
          </label>
          <input
            id="table-rows-input"
            className="dimensions-input"
            type="text"
            inputMode="numeric"
            value={rows}
            onChange={(e) => setRows(sanitizeNumberInput(e.target.value))}
            placeholder="e.g. 10"
          />

          <label className="dimensions-label" htmlFor="table-cols-input">
            Columns
          </label>
          <input
            id="table-cols-input"
            className="dimensions-input"
            type="text"
            inputMode="numeric"
            value={cols}
            onChange={(e) => setCols(sanitizeNumberInput(e.target.value))}
            placeholder="e.g. 5"
          />
        </div>

        <div className="modal-actions">
          <button className="modal-btn cancel" onClick={handleCancel}>
            Cancel
          </button>
          <button className="modal-btn create" onClick={handleSubmit} disabled={!canSubmit}>
            Submit
          </button>
        </div>
      </div>
    </div>
  );
}
