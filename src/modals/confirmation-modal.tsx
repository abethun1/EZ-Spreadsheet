import "../styles/modal.css";

interface ConfirmationModalProps {
  isOpen: boolean;
  title:    string;
  text:     string;
  onSubmit: () => void;
  onCancel: () => void;
}

export default function FunctionsModal({
  isOpen,
  title,
  text,
  onSubmit,
  onCancel,
}: ConfirmationModalProps) {
  
    if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">{title}</h2>
        <hr></hr>
        <p className="modal-text">
            {text}
        </p>

        <div className="modal-actions">
          <button className="modal-btn cancel" onClick={onCancel}>
            Cancel
          </button>

          <div className="modal-right-actions">
            <button className="modal-btn create" onClick={onSubmit}>
              Submit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
