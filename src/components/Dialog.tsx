import React, { useEffect, useRef } from 'react';

export function Dialog({ title, children, onClose, busy = false, drawer = false }: {
  title: string; children: React.ReactNode; onClose: () => void; busy?: boolean; drawer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-focus]')?.focus();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} aria-label={title} className={`vectr-dialog ${drawer ? 'drawer' : ''}`}
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    {children}
  </dialog>;
}
