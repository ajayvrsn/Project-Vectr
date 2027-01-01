import { Avatar } from './Avatar';
import { Dialog } from './Dialog';
import React, { useEffect, useState } from 'react';
import { X, MessageSquare, History, Copy, Trash2, Edit2, Send, Link2, ExternalLink, Check } from 'lucide-react';
import { isDemo } from '../environment';
import { issueUrl } from '../issueLinks';
import { Issue, Comment, ActivityLog, Attachment, User, Epic, Sprint, IssueStatus, IssuePriority } from '../types';
import { renderTypeIcon } from './BoardView';

interface IssueDetailModalProps {
  issue: Issue | null;
  comments: Comment[];
  activity: ActivityLog[];
  attachments: Attachment[];
  users: User[];
  epics: Epic[];
  sprints: Sprint[];
  currentUser: User;
  onClose: () => void;
  busy: boolean;
  error: string;
  onUpdateIssue: (issueId: string, updates: Partial<Issue>) => Promise<boolean>;
  onAddComment: (issueId: string, content: string) => Promise<boolean>;
  onAddAttachment: (issueId: string, fileUrl: string) => Promise<boolean>;
  onDuplicate: () => void;
  onDeleteIssue: (issueId: string) => void;
}

export const IssueDetailModal: React.FC<IssueDetailModalProps> = ({
  issue,
  comments,
  activity,
  attachments,
  users,
  epics,
  sprints,
  currentUser,
  onClose,
  busy,
  error,
  onUpdateIssue,
  onAddComment,
  onAddAttachment,
  onDuplicate,
  onDeleteIssue
}) => {
  if (!issue) return null;

  const [activeTab, setActiveTab] = useState<'comments' | 'history'>('comments');
  const [commentText, setCommentText] = useState('');
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [descriptionText, setDescriptionText] = useState(issue.description || '');
  const [uploadFileName, setUploadFileName] = useState('');

  const [summary, setSummary] = useState(issue.summary);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>('idle');
  useEffect(() => {
    if (copyState !== 'copied') return;
    const timer = setTimeout(() => setCopyState('idle'), 2500);
    return () => clearTimeout(timer);
  }, [copyState]);
  async function copyIssueLink() {
    try {
      await navigator.clipboard.writeText(issueUrl(issue.key));
      setCopyState('copied');
    } catch {
      setCopyState('manual');
    }
  }
  const handleSaveDescription = async () => {
    if (await onUpdateIssue(issue.id, { summary, description: descriptionText })) setIsEditingDescription(false);
  };
  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (commentText.trim() && await onAddComment(issue.id, commentText)) setCommentText('');
  };
  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await onAddAttachment(issue.id, uploadFileName)) setUploadFileName('');
  };

  const currentReporter = users.find(u => u.id === issue.reporterId);

  return (
    <Dialog title={issue.key} onClose={onClose} busy={busy} drawer>
      <div
        id="vectr-issue-detail-drawer"
        className="w-full max-w-4xl bg-[var(--surface)] h-full shadow-2xl flex flex-col overflow-hidden text-[var(--ink)] transition-colors duration-200"
      >
        {/* Drawer Header */}
        <div className="px-3 sm:px-6 py-3 shrink-0 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2 bg-[var(--wash)]">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--muted)]">
            {renderTypeIcon(issue.type)}
            <span className="tabular-nums font-bold text-[var(--ink)] text-sm">{issue.key}</span>
            <span className="hidden sm:inline">/ Issue details</span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 ml-auto">
            {!isDemo && <button onClick={copyIssueLink} aria-label="Copy issue link"
              title="Copy link for project members" className="secondary px-2 text-[var(--accent)]">
              {copyState === 'copied' ? <Check size={16}/> : <Link2 size={16}/>}
              <span aria-live="polite">{copyState === 'copied' ? 'Copied' : 'Copy link'}</span>
            </button>}
            <button disabled={busy}
              onClick={onDuplicate}
              title="Duplicate issue"
              aria-label="Duplicate issue"
              className="flex items-center gap-1.5 p-1.5 rounded text-sm hover:bg-zinc-200 dark:hover:bg-zinc-800"
            >
              <Copy className="w-4 h-4" />
              <span className="hidden sm:inline">Duplicate</span>
            </button>
            <button disabled={busy}
              onClick={() => {
                if (confirm(`Move ${issue.key} to Trash? Project members can restore it later.`)) {
                  onDeleteIssue(issue.id);
                }
              }}
              className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/50 text-[var(--muted)] hover:text-red-600 dark:hover:text-red-400 transition"
              aria-label="Move issue to Trash" title="Move issue to Trash"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            <button disabled={busy}
              aria-label="Close issue" onClick={onClose}
              className="p-1.5 rounded hover:bg-[#EBECF0] dark:hover:bg-zinc-800 text-[var(--muted)] hover:text-[#172B4D] dark:hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {!isDemo && copyState === 'manual' && <div className="shrink-0 px-4 py-3 text-sm border-b border-[var(--line)]">
          <label>Copy this link for project members
            <input className="field mt-1" readOnly autoFocus value={issueUrl(issue.key)}
              onFocus={e => e.currentTarget.select()} onClick={e => e.currentTarget.select()}/>
          </label>
        </div>}
        {error && <p className="notice" role="alert">{error}</p>}
        {/* Drawer Body - Left Main Content & Right Sidebar Metadata */}
        <div className="flex-1 flex flex-col md:flex-row overflow-y-auto [overflow-wrap:anywhere]">
          <h1 className="order-first p-4 bg-[var(--wash)] text-2xl font-bold md:hidden">{issue.summary}</h1>
          {/* Main Left Content */}
          <div className="md:flex-1 min-w-0 p-4 sm:p-6 space-y-6 border-r border-[var(--line)]">
            {/* Summary / Title */}
            <div>
              <h1 className="hidden md:block text-2xl font-bold text-[var(--ink)] leading-snug">{issue.summary}</h1>
            </div>

            {/* Description Section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-[var(--muted)] tracking-tight">Description</h3>
                {!isEditingDescription && (
                  <button disabled={busy}
                    onClick={() => setIsEditingDescription(true)}
                    className="text-sm text-[var(--accent)] hover:underline flex items-center gap-1 font-medium"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                )}
              </div>

              {isEditingDescription ? (
                <div className="space-y-2">
                  <input disabled={busy} aria-label="Summary" className="field" maxLength={240} value={summary} onChange={e => setSummary(e.target.value)}/>
                  <textarea disabled={busy} aria-label="Description" maxLength={20000}
                    rows={6}
                    value={descriptionText}
                    onChange={(e) => setDescriptionText(e.target.value)}
                    className="field"
                  />
                  <div className="flex items-center gap-2">
                    <button disabled={busy}
                      onClick={handleSaveDescription}
                      className="primary"
                    >
                      Save
                    </button>
                    <button disabled={busy}
                      onClick={() => { setSummary(issue.summary); setDescriptionText(issue.description); setIsEditingDescription(false); }}
                      className="px-3 py-1.5 bg-[#EBECF0] dark:bg-zinc-800 text-[var(--ink)] text-sm font-medium rounded hover:bg-[#DFE1E6]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-[var(--wash)] rounded border border-[var(--line)] text-sm text-[var(--ink)] leading-relaxed whitespace-pre-wrap font-sans">
                  {issue.description || <span className="text-[var(--muted)] italic">No description provided.</span>}
                </div>
              )}
            </div>

            {/* Attachments Section */}
            <div>
              <h3 className="text-sm font-bold text-[var(--muted)] tracking-tight mb-2">Links</h3>
              {attachments.length > 0 && (
                <div className="grid sm:grid-cols-2 gap-2 mb-3">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="p-2.5 bg-[var(--wash)] rounded border border-[var(--line)] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Link2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate text-[var(--ink)]">{att.fileName}</div>
                          <div className="truncate text-sm text-[var(--muted)]">{att.url}</div>
                        </div>
                      </div>
                      <a aria-label={"Open " + att.fileName}
                        href={att.url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 hover:bg-[#EBECF0] dark:hover:bg-zinc-800 rounded text-[var(--muted)]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              )}

              {/* Upload Form */}
              <form onSubmit={handleFileUpload} className="flex items-center gap-2">
                <input disabled={busy}
                  type="url" required aria-label="HTTPS link" maxLength={2048}
                  placeholder="https://…"
                  value={uploadFileName}
                  onChange={(e) => setUploadFileName(e.target.value)}
                  className="field min-w-0 flex-1"
                />
                <button disabled={busy}
                  type="submit"
                  className="primary"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Add link</span>
                </button>
              </form>
            </div>

            {/* Activity Stream Tabs (Comments vs History) */}
            <div className="border-t border-[var(--line)] pt-6">
              <div className="flex items-center gap-4 mb-4 border-b border-[var(--line)] pb-2">
                <button disabled={busy}
                  onClick={() => setActiveTab('comments')}
                  className={`flex items-center gap-1.5 text-sm font-bold pb-2 border-b-2 transition ${
                    activeTab === 'comments'
                      ? 'border-[var(--accent)] text-[var(--accent)]'
                      : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Comments ({comments.length})</span>
                </button>

                <button disabled={busy}
                  onClick={() => setActiveTab('history')}
                  className={`flex items-center gap-1.5 text-sm font-bold pb-2 border-b-2 transition ${
                    activeTab === 'history'
                      ? 'border-[var(--accent)] text-[var(--accent)]'
                      : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Activity History ({activity.length})</span>
                </button>
              </div>

              {/* Comments Tab */}
              {activeTab === 'comments' && (
                <div className="space-y-4">
                  <form onSubmit={handlePostComment} className="flex gap-3">
                    <Avatar user={currentUser}/>
                    <div className="min-w-0 flex-1 space-y-2">
                      <textarea disabled={busy}
                        rows={2}
                        aria-label="Comment" maxLength={8000} placeholder="Add a comment…"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        className="field"
                      />
                      <button disabled={busy}
                        type="submit"
                        className="primary"
                      >
                        <Send className="w-3 h-3" />
                        <span>Save Comment</span>
                      </button>
                    </div>
                  </form>

                  <div className="space-y-3 pt-2">
                    {comments.map((c) => {
                      const commentAuthor = users.find(u => u.id === c.userId);
                      return (
                        <div key={c.id} className="p-3 bg-[var(--wash)] rounded border border-[var(--line)] flex gap-3 text-sm">
                          <Avatar user={commentAuthor}/>
                          <div className="flex-1">
                            <div className="flex flex-wrap items-center justify-between mb-1">
                              <span className="font-bold text-[var(--ink)]">{commentAuthor?.name || 'Former member'}</span>
                              <span className="text-xs text-[var(--muted)] font-mono">
                                {new Date(c.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-[var(--ink)] whitespace-pre-wrap">{c.content}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* History Audit Log Tab */}
              {activeTab === 'history' && (
                <div className="space-y-3 text-sm">
                  {activity.length === 0 ? (
                    <div className="text-[var(--muted)] italic">No activity logged yet.</div>
                  ) : (
                    activity.map((log) => {
                      const user = users.find(u => u.id === log.userId);
                      return (
                        <div key={log.id} className="flex items-center gap-3 p-2 bg-[var(--wash)] rounded border border-[var(--line)]">
                          <Avatar user={user}/>
                          <div className="flex-1 min-w-0">
                            <span className="font-bold text-[var(--ink)]">{user?.name}</span> changed{' '}
                            <span className="tabular-nums text-[var(--accent)] font-semibold">{log.field}</span> from{' '}
                            <span className="line-through text-[var(--muted)]">{log.oldValue}</span> to{' '}
                            <span className="font-bold text-[var(--ink)]">{log.newValue}</span>
                          </div>
                          <span className="text-xs text-[var(--muted)] font-mono">
                            {new Date(log.timestamp).toLocaleString()}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar - Status, Assignee, Priority, Estimation */}
          <div className="order-first md:order-last grid w-full grid-cols-2 gap-3 md:block md:w-72 shrink-0 p-4 pt-0 md:pt-4 bg-[var(--wash)] md:space-y-4 md:overflow-y-auto md:sticky md:top-0">
            {/* Status Selector */}
            <div>
              <label className="text-sm font-bold text-[var(--muted)] tracking-tight block mb-1.5">
                Status
              </label>
              <select disabled={busy} aria-label="status"
                value={issue.status}
                onChange={(e) => onUpdateIssue(issue.id, { status: e.target.value as IssueStatus })}
                className="field"
              >
                <option value="BACKLOG">Backlog</option>
                <option value="SELECTED">To do</option>
                <option value="IN_PROGRESS">In progress</option>
                <option value="IN_REVIEW">In review</option>
                <option value="DONE">Done</option>
              </select>
            </div>

            {/* Assignee */}
            <div>
              <label className="text-sm font-bold text-[var(--muted)] tracking-tight block mb-1.5">
                Assignee
              </label>
              <select disabled={busy} aria-label="Assignee"
                value={issue.assigneeId || ''}
                onChange={(e) => onUpdateIssue(issue.id, { assigneeId: e.target.value || null })}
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

            {/* Priority */}
            <div>
              <label className="text-sm font-bold text-[var(--muted)] tracking-tight block mb-1.5">
                Priority
              </label>
              <select disabled={busy} aria-label="priority"
                value={issue.priority}
                onChange={(e) => onUpdateIssue(issue.id, { priority: e.target.value as IssuePriority })}
                className="field"
              >
                <option value="HIGHEST">Highest</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
                <option value="LOWEST">Lowest</option>
              </select>
            </div>

            {/* Story Points */}
            <div>
              <label className="text-sm font-bold text-[var(--muted)] tracking-tight block mb-1.5">
                Story points
              </label>
              <select disabled={busy} aria-label="Story points" className="field" value={issue.storyPoints}
                onChange={e => onUpdateIssue(issue.id, { storyPoints: Number(e.target.value) })}>
                {Array.from({ length: 41 }, (_, i) => <option key={i}>{i}</option>)}
              </select>
            </div>

            {/* Epic link */}
            <div>
              <label className="text-sm font-bold text-[var(--muted)] tracking-tight block mb-1.5">
                Epic Link
              </label>
              <select disabled={busy} aria-label="Epic"
                value={issue.epicId || ''}
                onChange={(e) => onUpdateIssue(issue.id, { epicId: e.target.value || null })}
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

            {/* Sprint Link */}
            <div>
              <label className="text-sm font-bold text-[var(--muted)] tracking-tight block mb-1.5">
                Sprint
              </label>
              <select disabled={busy} aria-label="Sprint"
                value={issue.sprintId || ''}
                onChange={(e) => onUpdateIssue(issue.id, { sprintId: e.target.value || null, status: issue.status === 'BACKLOG' ? 'SELECTED' : issue.status })}
                className="field"
              >
                <option value="">No sprint</option>
                {sprints.filter(s => s.status !== 'CLOSED' || s.id === issue.sprintId).map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Reporter */}
            <div className="col-span-2 pt-4 border-t border-[var(--line)] text-sm space-y-2 text-[var(--muted)]">
              <div>
                <span className="font-bold text-[var(--muted)]">Reporter:</span>{' '}
                <span className="font-semibold text-[var(--ink)]">{currentReporter?.name || 'Former member'}</span>
              </div>
              <div>
                <span className="font-bold text-[var(--muted)]">Created:</span>{' '}
                <span className="font-mono">{new Date(issue.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Dialog>
  );
};
