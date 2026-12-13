// Simple "Are you sure?" box
export default function ConfirmModal({ show, title, text, confirmText = 'Yes', danger, onConfirm, onCancel, children }) {
  if (!show) return null;
  return (
    <div className="pf-modal-back" onClick={onCancel}>
      <div className="pf-modal" onClick={e => e.stopPropagation()}>
        <h5>{title}</h5>
        {text && <p className="text-muted">{text}</p>}
        {children}
        <div className="d-flex justify-content-end gap-2 mt-3">
          <button className="btn btn-outline-secondary" onClick={onCancel}>Cancel</button>
          <button className={'btn ' + (danger ? 'btn-danger' : 'btn-primary')} onClick={onConfirm}>{confirmText}</button>
        </div>
      </div>
    </div>
  )
}
