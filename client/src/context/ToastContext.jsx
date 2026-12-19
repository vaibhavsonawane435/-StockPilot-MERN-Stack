import { createContext, useContext, useState } from 'react';
import { CheckCircle, X } from 'lucide-react';

const ToastContext = createContext(null);
export function ToastProvider({ children }) {
  const [message, setMessage] = useState('');
  function notify(text) {
    setMessage(text);
    window.clearTimeout(window.stockPilotToastTimer);
    window.stockPilotToastTimer = window.setTimeout(() => setMessage(''), 4000);
  }
  return (
    <ToastContext.Provider value={notify}>
      {children}
      {message && (
        <div className="toast" role="status">
          <CheckCircle size={19} />
          {message}
          <button aria-label="Dismiss notification" onClick={() => setMessage('')}>
            <X size={16} />
          </button>
        </div>
      )}
    </ToastContext.Provider>
  );
}
export const useToast = () => useContext(ToastContext);
