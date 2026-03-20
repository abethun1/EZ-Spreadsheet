import "../styles/modal.css";

interface CreateTableModalProps {
  isOpen: boolean;
  onCreate: () => void;
  onImport: () => void;
  onCancel: () => void;
}

export default function CreateTableModal({
  isOpen,
  onCreate,
  onImport,
  onCancel,
}: CreateTableModalProps) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">Create New Table</h2>
        <hr></hr>
        <p className="modal-text">
          Would you like to create a table or import a table?
        </p>

        <div className="modal-actions">
          <button className="modal-btn cancel" onClick={onCancel}>
            Cancel
          </button>

          <div className="modal-right-actions">
            <button className="modal-btn create" onClick={onCreate}>
              Create
            </button>
            <button className="modal-btn import" onClick={onImport}>
              Import
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
