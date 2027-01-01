import { Dialog } from './Dialog';
import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { Issue, IssueType, IssuePriority, User, Epic, Sprint, Project } from '../types';

interface CreateIssueModalProps {
  currentProject: Project;
  firstIssue?: boolean;
  source?: Issue;
  initialAssignee?: string;
  initialSprint?: string;
  destination?: 'board' | 'backlog';
  errorMessage?: string;
  users: User[];
  epics: Epic[];
  sprints: Sprint[];
  onClose: () => void;
  onCreateIssue: (issueData: {
    summary: string;
    description: string;
    type: IssueType;
    priority: IssuePriority;
    status?: 'SELECTED' | 'BACKLOG';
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
  firstIssue,
  source,
  initialAssignee,
  initialSprint,
  destination,
  errorMessage,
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
  const [assigneeId, setAssigneeId] = useState(users.find(u => u.id === (source ? source.assigneeId : initialAssignee))?.id ?? '');
  const [epicId, setEpicId] = useState(epics.find(e => e.id === source?.epicId)?.id ?? '');
  const [sprintId, setSprintId] = useState(source || destination === 'backlog' ? '' :
    initialSprint ?? sprints.find(s => s.status === 'ACTIVE')?.id ?? (destination ? 'board' : sprints[0]?.id ?? ''));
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
      sprintId: sprintId && sprintId !== 'board' ? sprintId : undefined,
      status: sprintId ? 'SELECTED' : 'BACKLOG',
      projectId: currentProject.id
    });

    setSaving(false);
    if (saved) onClose();
    else setError('Could not save this issue. Please try again.');
  };

  return (
    <Dialog title="Create issue" onClose={onClose} busy={saving}>
      <div id="vectr-create-issue-modal" className="panel w-full max-w-2xl max-h-[94dvh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between gap-2 p-4 sm:px-6 border-b border-[var(--line)]">
          <div className="min-w-0">
            <p className="truncate text-sm text-[var(--muted)]">{currentProject.name}</p>
            <h2 className="font-display text-2xl font-bold tracking-tight">{source ? 'Duplicate ' + source.key : 'Create issue'}</h2>
          </div>
          <button aria-label="Close" disabled={saving} onClick={onClose} className="icon-btn"><X size={20}/></button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 text-sm">
          {(error || errorMessage) && <div role="alert" className="notice">{errorMessage || error}</div>}

          {/* Summary */}
          <div>
            <label className="font-semibold block mb-1">
              Summary <span className="text-red-500">*</span>
            </label>
            <input aria-label="Summary"
              aria-describedby={firstIssue ? 'summary-hint' : undefined}
              type="text"
              placeholder="What needs to be done?"
              value={summary}
              onChange={(e) => {
                setSummary(e.target.value);
                if (error) setError('');
              }}
              className="field"
              data-focus maxLength={240} required
            />
            {firstIssue && <p id="summary-hint" className="mt-2 text-[var(--muted)]">
              A short title like “Review the homepage” is enough. You can fill in the rest later.
            </p>}
          </div>

          {/* Description */}
          <div>
            <label className="font-semibold block mb-1">Description</label>
            <textarea aria-label="Description"
              rows={3} maxLength={20000}
              placeholder="Add context or steps to reproduce…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="field"
            />
          </div>

          {/* Issue type & Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Issue type</label>
              <select aria-label="Issue type"
                value={type}
                onChange={(e) => setType(e.target.value as IssueType)}
                className="field"
              >
                <option value="STORY">Story</option>
                <option value="BUG">Bug</option>
                <option value="TASK">Task</option>
                <option value="SUBTASK">Subtask</option>
                <option value="EPIC">Epic issue</option>
              </select>
            </div>

            <div>
              <label className="font-semibold block mb-1">Priority</label>
              <select aria-label="Priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as IssuePriority)}
                className="field"
              >
                <option value="HIGHEST">Highest</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
                <option value="LOWEST">Lowest</option>
              </select>
            </div>
          </div>

          {/* Assignee, Story points, Epic, Sprint */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Assignee</label>
              <select aria-label="Assignee"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="field"
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold block mb-1">Story points</label>
              <input aria-label="Story points"
                type="number"
                min="0"
                max="40"
                value={storyPoints}
                onChange={(e) => setStoryPoints(Number(e.target.value))}
                className="field"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Epic link</label>
              <select aria-label="Epic link"
                value={epicId}
                onChange={(e) => setEpicId(e.target.value)}
                className="field"
              >
                <option value="">No epic</option>
                {epics.map((ep) => (
                  <option key={ep.id} value={ep.id}>
                    {ep.summary}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold block mb-1">Destination</label>
              <select aria-label="Destination"
                value={sprintId}
                onChange={(e) => setSprintId(e.target.value)}
                className="field"
              >
                <option value="">Backlog</option>
                <option value="board">To do (no sprint)</option>
                {sprints.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-[var(--line)] flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="primary"
            >
              {saving ? 'Saving…' : source ? 'Create Copy' : 'Create issue'}
            </button>
          </div>
        </form>
      </div>
    </Dialog>
  );
};
