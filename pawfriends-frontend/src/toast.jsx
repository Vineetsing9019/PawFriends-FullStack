import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

// Small green / red message near the bottom of the screen (above the bottom bar on phones). Tap it to close it.
const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const hide = useCallback(() => { clearTimeout(timer.current); setToast(null); }, []);

  // a new message starts its own 3.5 s: the timer of the message before it is stopped first
  const show = useCallback((message, type = 'success') => {
    clearTimeout(timer.current);
    setToast({ message, type, id: Date.now() });
    timer.current = setTimeout(() => setToast(null), type === 'danger' ? 5000 : 3500);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);
  const value = useMemo(() => ({ show, hide }), [show, hide]);

  // errors interrupt a screen reader (alert); everything else waits its turn (status)
  const urgent = toast?.type === 'danger';
  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast &&
        <div key={toast.id} className={'pf-toast alert alert-' + toast.type + ' shadow'} role={urgent ? 'alert' : 'status'}
          aria-live={urgent ? 'assertive' : 'polite'} onClick={hide}>
          {toast.message}
        </div>
      }
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext);
}
