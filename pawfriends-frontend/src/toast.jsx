import { createContext, useContext, useState } from 'react'

// Small green / red message at the bottom of the screen
const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  function show(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {toast &&
        <div className={'pf-toast alert alert-' + toast.type + ' shadow'} role="alert">
          {toast.message}
        </div>
      }
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext);
}
