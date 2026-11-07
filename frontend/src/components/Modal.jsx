import React from "react";

export default function Modal({ isOpen, title, subtitle, onClose, onSubmit, submitLabel = "Save changes", children }) {
  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSubmit) onSubmit(e);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="btn btn-icon" type="button" onClick={onClose} aria-label="Close dialog">
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} style={{ display: "contents" }}>
          <div className="modal-body">{children}</div>
          <div className="modal-footer">
            <button className="btn" type="button" onClick={onClose}>
              Cancel
            </button>
            {onSubmit && (
              <button className="btn btn-primary" type="submit">
                {submitLabel}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
