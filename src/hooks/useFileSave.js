import { useEffect, useState } from 'react';
import { serializeBackup } from '../storage.js';
import {
  chooseSaveFile,
  fileSaveSupported,
  forgetHandle,
  loadHandle,
  permissionOf,
  requestPermission,
  saveHandle,
  writeFile,
} from '../fileSave.js';

const now = () => new Date().toLocaleTimeString();

// Stato del file: none (non collegato), needs-permission (da ricollegare), ready (salva da solo), error
async function statusFor(handle) {
  const permission = await permissionOf(handle);
  return permission === 'granted'
    ? { kind: 'ready', text: `Auto-save on: ${handle.name}` }
    : { kind: 'needs-permission', text: `Click "Reconnect" to allow saving to ${handle.name}` };
}

// Salva da solo il file collegato ogni volta che i dati cambiano (dopo una breve pausa)
export function useFileSave(state) {
  const supported = fileSaveSupported();
  const [handle, setHandle] = useState(null);
  const [status, setStatus] = useState({ kind: 'none', text: '' });

  useEffect(() => {
    if (!supported) return undefined;
    let alive = true;
    loadHandle().then(async (saved) => {
      if (!alive || !saved) return;
      setHandle(saved);
      setStatus(await statusFor(saved));
    });
    return () => {
      alive = false;
    };
  }, [supported]);

  useEffect(() => {
    if (!handle || status.kind !== 'ready') return undefined;
    const id = setTimeout(async () => {
      try {
        await writeFile(handle, serializeBackup(state));
        setStatus({ kind: 'ready', text: `Auto-saved at ${now()} to ${handle.name}` });
      } catch {
        setStatus({ kind: 'error', text: 'Could not save to the file. Click "Reconnect" to try again.' });
      }
    }, 800);
    return () => clearTimeout(id);
  }, [state, handle, status.kind]);

  const connect = async () => {
    try {
      const chosen = await chooseSaveFile();
      await saveHandle(chosen);
      await writeFile(chosen, serializeBackup(state));
      setHandle(chosen);
      setStatus({ kind: 'ready', text: `Auto-saved at ${now()} to ${chosen.name}` });
    } catch (error) {
      if (error?.name !== 'AbortError') setStatus({ kind: 'error', text: 'Could not use the chosen file.' });
    }
  };

  const reconnect = async () => {
    if (!handle) return;
    const permission = await requestPermission(handle);
    setStatus(
      permission === 'granted'
        ? { kind: 'ready', text: `Auto-save on: ${handle.name}` }
        : { kind: 'needs-permission', text: 'Permission was not granted. Choose the file again.' },
    );
  };

  const disconnect = async () => {
    await forgetHandle();
    setHandle(null);
    setStatus({ kind: 'none', text: '' });
  };

  return { supported, handle, status, connect, reconnect, disconnect };
}
