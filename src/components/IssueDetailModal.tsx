import React, { useState } from 'react';
import {
  X,
  MessageSquare,
  Paperclip,
  Clock,
  History,
  Copy,
  Trash2,
  Check,
  Edit2,
  Send,
  UploadCloud,
  FileText,
  Bookmark,
  Bug,
  CheckSquare,
  Layers,
  ChevronDown,
  User as UserIcon,
  Flame,
  Download
} from 'lucide-react';
import { Issue, Comment, ActivityLog, Attachment, User, Epic, Sprint, IssueStatus, IssuePriority, IssueType } from '../types';
import { renderTypeIcon, renderPriorityIcon } from './BoardView';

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
  onUpdateIssue: (issueId: string, updates: Partial<Issue>) => void;
  onAddComment: (issueId: string, content: string) => void;
  onAddAttachment: (issueId: string, fileName: string, fileUrl: string) => void;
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

  const handleSaveDescription = () => {
    onUpdateIssue(issue.id, { description: descriptionText });
    setIsEditingDescription(false);
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onAddComment(issue.id, commentText);
    setCommentText('');
  };

  const handleFileUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFileName.trim()) return;
    onAddAttachment(
      issue.id,
      uploadFileName,
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80'
    );
    setUploadFileName('');
  };

  const currentAssignee = users.find(u => u.id === issue.assigneeId);
  const currentReporter = users.find(u => u.id === issue.reporterId);
  const currentEpic = epics.find(e => e.id === issue.epicId);
  const currentSprint = sprints.find(s => s.id === issue.sprintId);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end transition-opacity animate-in fade-in">
      <div
        id="vectr-issue-detail-drawer"
        className="w-full max-w-4xl bg-white dark:bg-[#121215] h-full shadow-2xl flex flex-col overflow-hidden text-[#172B4D] dark:text-zinc-100 transition-colors duration-200"
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#DFE1E6] dark:border-[#222226] flex items-center justify-between gap-4 bg-[#F4F5F7] dark:bg-[#18181C]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5E6C84] dark:text-zinc-400">
            {renderTypeIcon(issue.type)}
            <span className="font-mono font-bold text-[#172B4D] dark:text-white text-sm">{issue.key}</span>
            <span>/</span>
            <span>Issue Details</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onDuplicate}
              title="Duplicate issue"
              aria-label="Duplicate issue"
              className="flex items-center gap-1.5 p-1.5 rounded text-xs hover:bg-zinc-200 dark:hover:bg-zinc-800"
            >
              <Copy className="w-4 h-4" />
              <span className="hidden sm:inline">Duplicate</span>
            </button>
            <button
              onClick={() => {
                if (confirm(`Are you sure you want to delete ${issue.key}?`)) {
                  onDeleteIssue(issue.id);
                  onClose();
                }
              }}
              className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/50 text-[#5E6C84] dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 transition"
              title="Delete Issue"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded hover:bg-[#EBECF0] dark:hover:bg-[#27272A] text-[#5E6C84] dark:text-zinc-400 hover:text-[#172B4D] dark:hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Drawer Body - Left Main Content & Right Sidebar Metadata */}
        <div className="flex-1 flex flex-col md:flex-row overflow-y-auto">
          {/* Main Left Content */}
          <div className="flex-1 p-6 space-y-6 border-r border-[#DFE1E6] dark:border-[#222226]">
            {/* Summary / Title */}
            <div>
              <h1 className="text-xl font-bold text-[#172B4D] dark:text-white leading-snug">{issue.summary}</h1>
            </div>

            {/* Description Section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-[#5E6C84] uppercase tracking-wider">Description</h3>
                {!isEditingDescription && (
                  <button
                    onClick={() => setIsEditingDescription(true)}
                    className="text-xs text-[#0052CC] hover:underline flex items-center gap-1 font-medium"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                )}
              </div>

              {isEditingDescription ? (
                <div className="space-y-2">
                  <textarea
                    rows={6}
                    value={descriptionText}
                    onChange={(e) => setDescriptionText(e.target.value)}
                    className="w-full text-xs font-mono p-3 bg-white border border-[#DFE1E6] rounded focus:outline-none focus:border-[#0052CC]"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleSaveDescription}
                      className="px-3 py-1.5 bg-[#0052CC] hover:bg-[#0065FF] text-white text-xs font-medium rounded"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setIsEditingDescription(false)}
                      className="px-3 py-1.5 bg-[#EBECF0] text-[#172B4D] text-xs font-medium rounded hover:bg-[#DFE1E6]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-[#F4F5F7] rounded border border-[#DFE1E6] text-xs text-[#172B4D] leading-relaxed whitespace-pre-wrap font-sans">
                  {issue.description || <span className="text-[#5E6C84] italic">No description provided.</span>}
                </div>
              )}
            </div>

            {/* Attachments Section */}
            <div>
              <h3 className="text-xs font-bold text-[#5E6C84] uppercase tracking-wider mb-2">Attachments</h3>
              {attachments.length > 0 && (
                <div className="grid grid-cols-2 gap-2 mb-3">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="p-2.5 bg-[#F4F5F7] rounded border border-[#DFE1E6] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-[#0052CC] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate text-[#172B4D]">{att.fileName}</div>
                          <div className="text-[10px] text-[#5E6C84]">{(att.fileSize / 1024).toFixed(1)} KB</div>
                        </div>
                      </div>
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 hover:bg-[#EBECF0] rounded text-[#5E6C84]"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              )}

              {/* Upload Form */}
              <form onSubmit={handleFileUpload} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Attach file name (e.g. stack-trace.log)..."
                  value={uploadFileName}
                  onChange={(e) => setUploadFileName(e.target.value)}
                  className="flex-1 text-xs px-3 py-1.5 bg-white border border-[#DFE1E6] rounded focus:outline-none focus:border-[#0052CC]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-[#0052CC] hover:bg-[#0065FF] text-white text-xs font-medium rounded flex items-center gap-1 shrink-0"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Attach</span>
                </button>
              </form>
            </div>

            {/* Activity Stream Tabs (Comments vs History) */}
            <div className="border-t border-[#DFE1E6] pt-6">
              <div className="flex items-center gap-4 mb-4 border-b border-[#DFE1E6] pb-2">
                <button
                  onClick={() => setActiveTab('comments')}
                  className={`flex items-center gap-1.5 text-xs font-bold pb-2 border-b-2 transition ${
                    activeTab === 'comments'
                      ? 'border-[#0052CC] text-[#0052CC]'
                      : 'border-transparent text-[#5E6C84] hover:text-[#172B4D]'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Comments ({comments.length})</span>
                </button>

                <button
                  onClick={() => setActiveTab('history')}
                  className={`flex items-center gap-1.5 text-xs font-bold pb-2 border-b-2 transition ${
                    activeTab === 'history'
                      ? 'border-[#0052CC] text-[#0052CC]'
                      : 'border-transparent text-[#5E6C84] hover:text-[#172B4D]'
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
                    <img src={currentUser.avatar} alt="" className="w-7 h-7 rounded-full object-cover mt-1 border border-[#DFE1E6]" />
                    <div className="flex-1 space-y-2">
                      <textarea
                        rows={2}
                        placeholder="Add a comment... (use @name to mention team)"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        className="w-full text-xs p-2.5 border border-[#DFE1E6] rounded focus:outline-none focus:border-[#0052CC]"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 bg-[#0052CC] text-white text-xs font-medium rounded hover:bg-[#0065FF] flex items-center gap-1"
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
                        <div key={c.id} className="p-3 bg-[#F4F5F7] rounded border border-[#DFE1E6] flex gap-3 text-xs">
                          <img
                            src={commentAuthor?.avatar || currentUser.avatar}
                            alt=""
                            className="w-7 h-7 rounded-full object-cover shrink-0 border border-[#DFE1E6]"
                          />
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-bold text-[#172B4D]">{commentAuthor?.name || 'User'}</span>
                              <span className="text-[10px] text-[#5E6C84] font-mono">
                                {new Date(c.createdAt).toLocaleTimeString()}
                              </span>
                            </div>
                            <p className="text-[#172B4D] whitespace-pre-wrap">{c.content}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* History Audit Log Tab */}
              {activeTab === 'history' && (
                <div className="space-y-3 text-xs">
                  {activity.length === 0 ? (
                    <div className="text-[#5E6C84] italic">No activity logged yet.</div>
                  ) : (
                    activity.map((log) => {
                      const user = users.find(u => u.id === log.userId);
                      return (
                        <div key={log.id} className="flex items-center gap-3 p-2 bg-[#F4F5F7] rounded border border-[#DFE1E6]">
                          <img src={user?.avatar} alt="" className="w-5 h-5 rounded-full object-cover border border-[#DFE1E6]" />
                          <div className="flex-1 min-w-0">
                            <span className="font-bold text-[#172B4D]">{user?.name}</span> changed{' '}
                            <span className="font-mono text-[#0052CC] font-semibold">{log.field}</span> from{' '}
                            <span className="line-through text-[#5E6C84]">{log.oldValue}</span> to{' '}
                            <span className="font-bold text-[#172B4D]">{log.newValue}</span>
                          </div>
                          <span className="text-[10px] text-[#5E6C84] font-mono">
                            {new Date(log.timestamp).toLocaleTimeString()}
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
          <div className="w-full md:w-80 p-6 bg-[#F4F5F7] space-y-6">
            {/* Status Selector */}
            <div>
              <label className="text-xs font-bold text-[#5E6C84] uppercase tracking-wider block mb-1.5">
                Workflow Status
              </label>
              <select
                value={issue.status}
                onChange={(e) => onUpdateIssue(issue.id, { status: e.target.value as IssueStatus })}
                className="w-full text-xs font-bold bg-white border border-[#DFE1E6] rounded p-2 text-[#172B4D] focus:outline-none focus:border-[#0052CC]"
              >
                <option value="BACKLOG">BACKLOG</option>
                <option value="SELECTED">TO DO</option>
                <option value="IN_PROGRESS">IN PROGRESS</option>
                <option value="IN_REVIEW">IN REVIEW</option>
                <option value="DONE">DONE</option>
              </select>
            </div>

            {/* Assignee */}
            <div>
              <label className="text-xs font-bold text-[#5E6C84] uppercase tracking-wider block mb-1.5">
                Assignee
              </label>
              <select
                value={issue.assigneeId || ''}
                onChange={(e) => onUpdateIssue(issue.id, { assigneeId: e.target.value || undefined })}
                className="w-full text-xs bg-white border border-[#DFE1E6] rounded p-2 text-[#172B4D] focus:outline-none focus:border-[#0052CC]"
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>

            {/* Priority */}
            <div>
              <label className="text-xs font-bold text-[#5E6C84] uppercase tracking-wider block mb-1.5">
                Priority
              </label>
              <select
                value={issue.priority}
                onChange={(e) => onUpdateIssue(issue.id, { priority: e.target.value as IssuePriority })}
                className="w-full text-xs bg-white border border-[#DFE1E6] rounded p-2 text-[#172B4D] focus:outline-none focus:border-[#0052CC]"
              >
                <option value="HIGHEST">HIGHEST</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
                <option value="LOWEST">LOWEST</option>
              </select>
            </div>

            {/* Story Points */}
            <div>
              <label className="text-xs font-bold text-[#5E6C84] uppercase tracking-wider block mb-1.5">
                Story Points Estimate
              </label>
              <input
                type="number"
                min="0"
                max="40"
                value={issue.storyPoints}
                onChange={(e) => onUpdateIssue(issue.id, { storyPoints: Number(e.target.value) })}
                className="w-full text-xs font-mono font-bold bg-white border border-[#DFE1E6] rounded p-2 text-[#172B4D] focus:outline-none focus:border-[#0052CC]"
              />
            </div>

            {/* Epic Link */}
            <div>
              <label className="text-xs font-bold text-[#5E6C84] uppercase tracking-wider block mb-1.5">
                Epic Link
              </label>
              <select
                value={issue.epicId || ''}
                onChange={(e) => onUpdateIssue(issue.id, { epicId: e.target.value || undefined })}
                className="w-full text-xs bg-white border border-[#DFE1E6] rounded p-2 text-[#172B4D] focus:outline-none focus:border-[#0052CC]"
              >
                <option value="">No Epic</option>
                {epics.map((ep) => (
                  <option key={ep.id} value={ep.id}>
                    {ep.summary}
                  </option>
                ))}
              </select>
            </div>

            {/* Sprint Link */}
            <div>
              <label className="text-xs font-bold text-[#5E6C84] uppercase tracking-wider block mb-1.5">
                Sprint
              </label>
              <select
                value={issue.sprintId || ''}
                onChange={(e) => onUpdateIssue(issue.id, { sprintId: e.target.value || undefined })}
                className="w-full text-xs bg-white border border-[#DFE1E6] rounded p-2 text-[#172B4D] focus:outline-none focus:border-[#0052CC]"
              >
                <option value="">Backlog (No Sprint)</option>
                {sprints.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Reporter */}
            <div className="pt-4 border-t border-[#DFE1E6] text-xs space-y-2 text-[#5E6C84]">
              <div>
                <span className="font-bold text-[#5E6C84]">Reporter:</span>{' '}
                <span className="font-semibold text-[#172B4D]">{currentReporter?.name || 'Admin'}</span>
              </div>
              <div>
                <span className="font-bold text-[#5E6C84]">Created:</span>{' '}
                <span className="font-mono">{new Date(issue.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
