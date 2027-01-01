import { Dialog } from './Dialog';
import { isDemo } from '../environment';
import React, { useState } from 'react';
import { X } from 'lucide-react';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateProject: (projectData: {
    name: string;
    key: string;
    description: string;
    category: string;
    icon: string;
  }) => Promise<boolean>;
  errorMessage?: string;
}

const EMOJI_ICONS = ['⚡', '🛒', '📱', '☁️', '🚀', '🎨', '🛡️', '📊', '🔧', '🎯'];

export const CreateProjectModal: React.FC<CreateProjectModalProps> = ({
  isOpen,
  onClose,
  onCreateProject,
  errorMessage
}) => {
  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Software Engineering');
  const [icon, setIcon] = useState('⚡');
  const [error, setError] = useState('');

  const [saving, setSaving] = useState(false);
  const [customKey, setCustomKey] = useState(false);
  if (!isOpen) return null;

  const handleNameChange = (val: string) => {
    setName(val);
    if (!customKey) {
      const generated = val.replace(/[^a-zA-Z]/g, '').substring(0, 4).toUpperCase();
      setKey(generated);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Project name is required');
      return;
    }
    if (!/^[A-Z0-9]{1,8}$/.test(key)) {
      setError('Use 1–8 letters or numbers for the project key.');
      return;
    }

    if (saving) return;
    setSaving(true);
    setError('');
    const saved = await onCreateProject({
      name: name.trim(),
      key: key.trim().toUpperCase(),
      description: description.trim(),
      category,
      icon
    });

    setSaving(false);
    if (saved) onClose();
  };

  return (
    <Dialog title="Create project" onClose={onClose} busy={saving}>
      <div className="panel w-full max-w-lg max-h-[94dvh] overflow-y-auto p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold tracking-tight">Create project</h2>
          <button aria-label="Close" disabled={saving} onClick={onClose} className="icon-btn"><X size={20}/></button>
        </div>
        <p className="text-sm text-[var(--muted)]">{isDemo ? 'This demo project stays in this tab. Use sample data only.' :
          'Only you can access this project until you invite a teammate.'}</p>
        {(error || errorMessage) && <p role="alert" className="notice mt-3">{error || errorMessage}</p>}

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <label className="block text-sm font-semibold mb-1">
              Project name <span className="text-red-500">*</span>
            </label>
            <input aria-label="Project name"
              type="text"
              required
              data-focus maxLength={100} placeholder="e.g. Mobile App Redesign"
              value={name}
              onChange={e => handleNameChange(e.target.value)}
              className="field"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold mb-1">
                Project key <span className="text-red-500">*</span>
              </label>
              <input aria-label="Project key"
                type="text"
                required
                maxLength={8}
                placeholder="MOB"
                value={key}
                onChange={e => { setKey(e.target.value.toUpperCase()); setCustomKey(!!e.target.value); }}
                className="field"
              />
              <span className="text-xs text-[var(--muted)] mt-0.5 block">Prefix for issue IDs</span>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">
                Category
              </label>
              <select aria-label="Category"
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="field"
              >
                <option value="Software Engineering">Software</option>
                <option value="Mobile Apps">Mobile Apps</option>
                <option value="Platform & Security">Platform</option>
                <option value="Product Design">Design</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">
              Project icon
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EMOJI_ICONS.map(ic => (
                <button
                  type="button"
                  key={ic} aria-pressed={icon === ic}
                  onClick={() => setIcon(ic)}
                  className="icon-btn border border-[var(--line)] aria-pressed:bg-[var(--highlight)] aria-pressed:border-[var(--accent)]"
                >
                  {ic}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">
              Description
            </label>
            <textarea aria-label="Description"
              rows={3} maxLength={4000}
              placeholder="Brief description of the project goals..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="field"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-[var(--line)]">
            <button
              type="button" disabled={saving}
              onClick={onClose}
              className="secondary"
            >
              Cancel
            </button>
            <button
              type="submit" disabled={saving}
              className="primary"
            >
              Create project
            </button>
          </div>
        </form>
      </div>
    </Dialog>
  );
};
