import { useEffect, useId, useRef } from 'react'

// Simple "Are you sure?" box.
// busy = the action is running: both buttons are off and the box cannot be closed, so a second tap does nothing.
export default function ConfirmModal({ show, title, text, confirmText = 'Yes', cancelText = 'Cancel', danger, busy = false, onConfirm, onCancel, children }) {
  const titleId = useId();
  const box = useRef(null);
  const cancelButton = useRef(null);
  const live = useRef({});
  live.current = { busy, onCancel };

  useEffect(() => {
    if (!show) return;
    const opener = document.activeElement;        // focus goes back here when the box closes
    const scroll = document.body.style.overflow;
    document.body.style.overflow = 'hidden';      // the page behind does not scroll
    cancelButton.current?.focus();                // the safe button first

    function onKey(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (!live.current.busy) live.current.onCancel?.();
      }
      if (e.key === 'Tab' && box.current) {       // Tab stays inside the box
        const stops = [...box.current.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(el => !el.disabled);
        if (stops.length === 0) { e.preventDefault(); return; }
        const first = stops[0], last = stops[stops.length - 1];
        if (!box.current.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = scroll;
      if (opener && opener.isConnected && typeof opener.focus === 'function') opener.focus();
    };
  }, [show]);

  if (!show) return null;
  return (
    <div className="pf-modal-back" onClick={() => !busy && onCancel?.()}>
      <div className="pf-modal" ref={box} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-busy={busy || undefined} onClick={e => e.stopPropagation()}>
        <h2 className="h5" id={titleId}>{title}</h2>
        {text && <p className="text-muted">{text}</p>}
        {children}
        <div className="d-flex justify-content-end gap-2 mt-3">
          <button type="button" ref={cancelButton} className="btn btn-outline-secondary" onClick={onCancel} disabled={busy}>{cancelText}</button>
          <button type="button" className={'btn ' + (danger ? 'btn-danger' : 'btn-primary')} onClick={onConfirm} disabled={busy}>{confirmText}</button>
        </div>
      </div>
    </div>
  )
}
