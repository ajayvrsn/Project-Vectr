import React, { useState } from 'react';
import { Project } from '../types';
import { FolderPlus, X, Sparkles } from 'lucide-react';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateProject: (projectData: {
    name: string;
    key: string;
    description: string;
    category: string;
    icon: string;
  }) => void;
  isDarkMode: boolean;
}

const EMOJI_ICONS = ['⚡', '🛒', '📱', '☁️', '🚀', '🎨', '🛡️', '📊', '🔧', '🎯'];

export const CreateProjectModal: React.FC<CreateProjectModalProps> = ({
  isOpen,
  onClose,
  onCreateProject,
  isDarkMode
}) => {
  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Software Engineering');
  const [icon, setIcon] = useState('⚡');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleNameChange = (val: string) => {
    setName(val);
    if (!key || key === val.substring(0, 3).toUpperCase()) {
      const generated = val.replace(/[^a-zA-Z]/g, '').substring(0, 4).toUpperCase();
      setKey(generated);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Project name is required');
      return;
    }
    if (!key.trim()) {
      setError('Project key is required');
      return;
    }

    onCreateProject({
      name: name.trim(),
      key: key.trim().toUpperCase(),
      description: description.trim(),
      category,
      icon
    });

    // Reset and close
    setName('');
    setKey('');
    setDescription('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className={`w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl p-6 shadow-2xl border transition-all ${
        isDarkMode ? 'bg-[#141416] text-white border-[#2A2A30]' : 'bg-white text-zinc-900 border-zinc-200'
      }`}>
        <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-[#222226]">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-zinc-100 dark:bg-[#1A1A1E]">
              <FolderPlus className="w-5 h-5 text-zinc-900 dark:text-[#CCFF00]" />
            </div>
            <div>
              <h2 className="font-bold text-base">Create New Project</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Set up your private project workspace</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-[#222228] text-zinc-400 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-2.5 rounded-lg text-xs bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300 border border-red-200 dark:border-red-900">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
              Project Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Mobile App Redesign"
              value={name}
              onChange={e => handleNameChange(e.target.value)}
              className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none transition ${
                isDarkMode 
                  ? 'bg-[#18181C] text-white border-[#2A2A30] focus:border-[#CCFF00]' 
                  : 'bg-white text-zinc-900 border-zinc-200 focus:border-zinc-400'
              }`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Project Key <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={8}
                placeholder="MOB"
                value={key}
                onChange={e => setKey(e.target.value.toUpperCase())}
                className={`w-full px-3 py-2 text-xs font-mono font-bold uppercase rounded-lg border focus:outline-none transition ${
                  isDarkMode 
                    ? 'bg-[#18181C] text-[#CCFF00] border-[#2A2A30]' 
                    : 'bg-white text-zinc-900 border-zinc-200'
                }`}
              />
              <span className="text-[10px] text-zinc-400 mt-0.5 block">Prefix for issue IDs</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className={`w-full px-2.5 py-2 text-xs rounded-lg border focus:outline-none transition ${
                  isDarkMode 
                    ? 'bg-[#18181C] text-white border-[#2A2A30]' 
                    : 'bg-white text-zinc-900 border-zinc-200'
                }`}
              >
                <option value="Software Engineering">Software</option>
                <option value="Mobile Apps">Mobile Apps</option>
                <option value="Platform & Security">Platform</option>
                <option value="Product Design">Design</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
              Project Icon
            </label>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {EMOJI_ICONS.map(ic => (
                <button
                  type="button"
                  key={ic}
                  onClick={() => setIcon(ic)}
                  className={`w-8 h-8 rounded-lg text-sm flex items-center justify-center transition border ${
                    icon === ic
                      ? (isDarkMode ? 'bg-[#222228] border-[#CCFF00] scale-110' : 'bg-zinc-200 border-zinc-900 scale-110')
                      : (isDarkMode ? 'bg-[#18181C] border-[#2A2A30]' : 'bg-zinc-100 border-zinc-200')
                  }`}
                >
                  {ic}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              placeholder="Brief description of the project goals..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none transition ${
                isDarkMode 
                  ? 'bg-[#18181C] text-white border-[#2A2A30]' 
                  : 'bg-white text-zinc-900 border-zinc-200'
              }`}
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-zinc-200 dark:border-[#222226]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold rounded-xl hover:bg-zinc-100 dark:hover:bg-[#222228] transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-[#CCFF00] dark:text-black dark:hover:bg-[#B8E600] rounded-xl shadow-xs transition"
            >
              Create Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
