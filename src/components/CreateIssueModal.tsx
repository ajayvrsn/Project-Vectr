import React, { useState } from 'react';
import { X, Plus, Bookmark, Bug, CheckSquare, Layers } from 'lucide-react';
import { Issue, IssueType, IssuePriority, User, Epic, Sprint, Project } from '../types';

interface CreateIssueModalProps {
  currentProject: Project;
  source?: Issue;
  users: User[];
  epics: Epic[];
  sprints: Sprint[];
  onClose: () => void;
  onCreateIssue: (issueData: {
    summary: string;
    description: string;
    type: IssueType;
    priority: IssuePriority;
    storyPoints: number;
    assigneeId?: string;
    epicId?: string;
    sprintId?: string;
    projectId: string;
    labels?: string[];
    components?: string[];
  }) => Promise<boolean>;
}

export const CreateIssueModal: React.FC<CreateIssueModalProps> = ({
  currentProject,
  source,
  users,
  epics,
  sprints,
  onClose,
  onCreateIssue
}) => {
  const [summary, setSummary] = useState(source ? `Copy of ${source.summary}` : '');
  const [description, setDescription] = useState(source?.description ?? '');
  const [type, setType] = useState<IssueType>(source?.type ?? 'STORY');
  const [priority, setPriority] = useState<IssuePriority>(source?.priority ?? 'MEDIUM');
  const [storyPoints, setStoryPoints] = useState(source?.storyPoints ?? 3);
  const [assigneeId, setAssigneeId] = useState(users.find(u => u.id === source?.assigneeId)?.id ?? '');
  const [epicId, setEpicId] = useState(epics.find(e => e.id === source?.epicId)?.id ?? '');
  const [sprintId, setSprintId] = useState(source ? '' : sprints[0]?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!summary.trim()) {
      setError('Issue Summary is required');
      return;
    }

    setSaving(true);
    const saved = await onCreateIssue({
      labels: source?.labels,
      components: source?.components,
      summary,
      description,
      type,
      priority,
      storyPoints,
      assigneeId: assigneeId || undefined,
      epicId: epicId || undefined,
      sprintId: sprintId || undefined,
      projectId: currentProject.id
    });

    setSaving(false);
    if (saved) onClose();
    else setError('Could not save this issue. Please try again.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        id="vectr-create-issue-modal"
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white dark:bg-[#121215] rounded-xl shadow-2xl border border-[#DFE1E6] dark:border-[#2A2A30] text-[#172B4D] dark:text-zinc-100 animate-in zoom-in-95 transition-colors duration-200"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#F4F5F7] dark:bg-[#18181C] border-b border-[#DFE1E6] dark:border-[#222226] flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-[#172B4D] dark:text-white text-base">
            <Plus className="w-5 h-5 text-[#0052CC] dark:text-[#CCFF00]" />
            <span>{source ? 'Duplicate ' + source.key : 'Create Issue'} in {currentProject.name}</span>
          </div>
          <button disabled={saving} onClick={onClose} className="p-1 rounded hover:bg-[#EBECF0] dark:hover:bg-[#27272A] text-[#5E6C84] dark:text-zinc-400 hover:text-[#172B4D] dark:hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && <div className="p-3 bg-red-50 text-red-700 font-semibold rounded border border-red-200">{error}</div>}

          {/* Issue Type & Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-[#5E6C84] dark:text-zinc-400 uppercase tracking-wider block mb-1">Issue Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as IssueType)}
                className="w-full bg-white dark:bg-[#18181C] border border-[#DFE1E6] dark:border-[#2E2E36] rounded p-2 font-semibold text-[#172B4D] dark:text-white focus:outline-none focus:border-[#0052CC] dark:focus:border-[#CCFF00]"
              >
                <option value="STORY">🟢 Story</option>
                <option value="BUG">🔴 Bug</option>
                <option value="TASK">🔵 Task</option>
                <option value="SUBTASK">Subtask</option>
                <option value="EPIC">🟣 Epic</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-[#5E6C84] dark:text-zinc-400 uppercase tracking-wider block mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as IssuePriority)}
                className="w-full bg-white dark:bg-[#18181C] border border-[#DFE1E6] dark:border-[#2E2E36] rounded p-2 text-[#172B4D] dark:text-white focus:outline-none focus:border-[#0052CC] dark:focus:border-[#CCFF00]"
              >
                <option value="HIGHEST">HIGHEST</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
                <option value="LOWEST">LOWEST</option>
              </select>
            </div>
          </div>

          {/* Summary */}
          <div>
            <label className="font-bold text-[#5E6C84] dark:text-zinc-400 uppercase tracking-wider block mb-1">
              Summary <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g., Implement OAuth2 refresh token revocation queue"
              value={summary}
              onChange={(e) => {
                setSummary(e.target.value);
                if (error) setError('');
              }}
              className="w-full bg-white dark:bg-[#18181C] border border-[#DFE1E6] dark:border-[#2E2E36] rounded p-2.5 text-sm font-medium text-[#172B4D] dark:text-white placeholder:text-zinc-500 focus:border-[#0052CC] dark:focus:border-[#CCFF00] focus:outline-none"
              autoFocus
            />
          </div>

          {/* Description */}
          <div>
            <label className="font-bold text-[#5E6C84] dark:text-zinc-400 uppercase tracking-wider block mb-1">Description</label>
            <textarea
              rows={4}
              placeholder="Provide objective requirements, steps to reproduce, or technical details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-white dark:bg-[#18181C] border border-[#DFE1E6] dark:border-[#2E2E36] rounded p-2.5 text-xs font-mono text-[#172B4D] dark:text-white placeholder:text-zinc-500 focus:border-[#0052CC] dark:focus:border-[#CCFF00] focus:outline-none"
            />
          </div>

          {/* Assignee, Story Points, Epic, Sprint */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-[#5E6C84] dark:text-zinc-400 uppercase tracking-wider block mb-1">Assignee</label>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full bg-white dark:bg-[#18181C] border border-[#DFE1E6] dark:border-[#2E2E36] rounded p-2 text-[#172B4D] dark:text-white focus:outline-none focus:border-[#0052CC] dark:focus:border-[#CCFF00]"
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-[#5E6C84] dark:text-zinc-400 uppercase tracking-wider block mb-1">Story Points</label>
              <input
                type="number"
                min="0"
                max="40"
                value={storyPoints}
                onChange={(e) => setStoryPoints(Number(e.target.value))}
                className="w-full bg-white dark:bg-[#18181C] border border-[#DFE1E6] dark:border-[#2E2E36] rounded p-2 font-mono font-bold text-[#172B4D] dark:text-white focus:outline-none focus:border-[#0052CC] dark:focus:border-[#CCFF00]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-[#5E6C84] dark:text-zinc-400 uppercase tracking-wider block mb-1">Epic Link</label>
              <select
                value={epicId}
                onChange={(e) => setEpicId(e.target.value)}
                className="w-full bg-white dark:bg-[#18181C] border border-[#DFE1E6] dark:border-[#2E2E36] rounded p-2 text-[#172B4D] dark:text-white focus:outline-none focus:border-[#0052CC] dark:focus:border-[#CCFF00]"
              >
                <option value="">No Epic</option>
                {epics.map((ep) => (
                  <option key={ep.id} value={ep.id}>
                    {ep.summary}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-[#5E6C84] dark:text-zinc-400 uppercase tracking-wider block mb-1">Sprint</label>
              <select
                value={sprintId}
                onChange={(e) => setSprintId(e.target.value)}
                className="w-full bg-white dark:bg-[#18181C] border border-[#DFE1E6] dark:border-[#2E2E36] rounded p-2 text-[#172B4D] dark:text-white focus:outline-none focus:border-[#0052CC] dark:focus:border-[#CCFF00]"
              >
                <option value="">Backlog</option>
                {sprints.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-[#DFE1E6] dark:border-[#222226] flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="px-4 py-2 bg-[#EBECF0] hover:bg-[#DFE1E6] text-[#172B4D] dark:bg-[#1C1C20] dark:hover:bg-[#27272A] dark:text-white font-semibold rounded transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-[#0052CC] hover:bg-[#0065FF] text-white dark:bg-[#CCFF00] dark:text-black dark:hover:bg-[#B8E600] font-bold rounded shadow-xs transition"
            >
              {saving ? 'Saving…' : source ? 'Create Copy' : 'Create Issue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
