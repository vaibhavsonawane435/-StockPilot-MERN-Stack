import { useState } from 'react';
import { errorMessage } from '../services/api';
import { Modal } from './common';

export default function Confirm({ title, children, close, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
      close();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={title} close={close}>
      <p>{children}</p>
      {error && (
        <div role="alert" className="inline-error">
          {error}
        </div>
      )}
      <div className="modal-actions">
        <button className="button secondary" onClick={close} disabled={busy}>
          Cancel
        </button>
        <button className="button danger" onClick={confirm} disabled={busy}>
          {busy ? 'Working…' : 'Confirm deletion'}
        </button>
      </div>
    </Modal>
  );
}
