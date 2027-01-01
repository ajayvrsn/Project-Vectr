import React, { useState } from 'react';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
import { demoStorage, demoStorageKey } from '../environment';
import { Dialog } from './Dialog';

export function DemoBar({ projectKey }: { projectKey: string }) {
  const [confirm, setConfirm] = useState(false);
  function reset() {
    demoStorage.removeItem(demoStorageKey);
    demoStorage.removeItem('demo_' + projectKey);
    demoStorage.removeItem('demo_vectr_view');
    location.reload();
  }
  return <>
    <div className="demo-bar">
      <strong>Demo</strong>
      <span className="hidden sm:inline">Your changes stay in this tab. Use sample data only.</span>
      <span className="sm:hidden">This tab only</span>
      <button onClick={() => setConfirm(true)} aria-label="Reset demo">
        <RotateCcw size={14}/>Reset
      </button>
      <a href="https://github.com/ajayvrsn/Project-Vectr" target="_blank" rel="noopener noreferrer">
        GitHub<ArrowUpRight size={15}/>
      </a>
    </div>
    {confirm && <Dialog title="Reset demo" onClose={() => setConfirm(false)}>
      <div className="panel max-w-sm space-y-4 p-6">
        <h2 className="text-xl font-bold">Reset the demo?</h2>
        <p>This restores the sample projects and discards all your changes in this tab.</p>
        <div className="flex justify-end gap-2">
          <button data-focus className="secondary" onClick={() => setConfirm(false)}>Cancel</button>
          <button className="primary" onClick={reset}>Reset demo</button>
        </div>
      </div>
    </Dialog>}
  </>;
}
