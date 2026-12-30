import React, { useState } from 'react';
import { FileCode2, Database, ShieldCheck, Cpu, Layers, Server, Container, GitFork, CheckCircle, Copy } from 'lucide-react';

export const ArchitectureHub: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'erd' | 'prisma' | 'docker' | 'cicd'>('erd');
  const [copied, setCopied] = useState(false);

  const prismaSnippet = `// PostgreSQL Database Schema (Prisma ORM)
model User {
  id           String        @id @default(uuid())
  email        String        @unique
  passwordHash String
  name         String
  role         Role          @default(DEVELOPER)
  issues       Issue[]       @relation("AssigneeRelation")
}

model Issue {
  id          String        @id @default(uuid())
  key         String        @unique
  summary     String
  type        IssueType
  status      IssueStatus
  priority    IssuePriority
  storyPoints Int
  assignee    User?         @relation("AssigneeRelation", fields: [assigneeId], references: [id])
  projectId   String
  createdAt   DateTime      @default(now())

  @@index([projectId, status])
  @@index([key])
}`;

  const examples = {
    prisma: prismaSnippet,
    docker: 'docker compose up --build -d\ndocker compose logs app\ndocker compose down',
    cicd: '# Checks run in CI on Node 22\nnpm ci\nnpm run lint\nnpm test\nnpm run build\ndocker build -t vectr:ci .'
  };
  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this snippet', text);
    }
  };

  return (
    <div id="architecture-hub-view" className="p-4 sm:p-6 md:p-8 flex-1 flex flex-col h-full overflow-y-auto bg-white text-[#172B4D] dark:bg-[#09090B] dark:text-zinc-100 transition-colors duration-200">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#DFE1E6] dark:border-[#27272A] pb-4">
        <div>
          <div className="flex items-center gap-2 text-[var(--accent)] font-mono text-xs font-bold uppercase tracking-wider mb-1">
            <Cpu className="w-4 h-4" />
            <span>Developer tools</span>
          </div>
          <h1 className="text-2xl font-bold text-[#172B4D] dark:text-white tracking-tight">System architecture</h1>
          <p className="text-xs text-[#5E6C84] dark:text-zinc-400">Vectr uses SQLite. The Prisma tab shows a proposed PostgreSQL schema.</p>
        </div>

        <div className="flex items-center gap-1.5 bg-[#F4F5F7] dark:bg-[#121215] p-1.5 rounded-lg border border-[#DFE1E6] dark:border-[#222226] text-xs font-mono overflow-x-auto">
          <button
            onClick={() => setActiveTab('erd')}
            className={`px-3 py-1.5 rounded-md font-bold transition ${
              activeTab === 'erd'
                ? 'bg-[var(--highlight)] text-[var(--accent)]'
                : 'text-[#5E6C84] dark:text-zinc-400 hover:text-[#172B4D] dark:hover:text-white'
            }`}
          >
            ERD Diagram
          </button>
          <button
            onClick={() => setActiveTab('prisma')}
            className={`px-3 py-1.5 rounded-md font-bold transition ${
              activeTab === 'prisma'
                ? 'bg-[var(--highlight)] text-[var(--accent)]'
                : 'text-[#5E6C84] dark:text-zinc-400 hover:text-[#172B4D] dark:hover:text-white'
            }`}
          >
            Prisma Schema
          </button>
          <button
            onClick={() => setActiveTab('docker')}
            className={`px-3 py-1.5 rounded-md font-bold transition ${
              activeTab === 'docker'
                ? 'bg-[var(--highlight)] text-[var(--accent)]'
                : 'text-[#5E6C84] dark:text-zinc-400 hover:text-[#172B4D] dark:hover:text-white'
            }`}
          >
            Docker Config
          </button>
          <button
            onClick={() => setActiveTab('cicd')}
            className={`px-3 py-1.5 rounded-md font-bold transition ${
              activeTab === 'cicd'
                ? 'bg-[var(--highlight)] text-[var(--accent)]'
                : 'text-[#5E6C84] dark:text-zinc-400 hover:text-[#172B4D] dark:hover:text-white'
            }`}
          >
            GitHub Actions
          </button>
        </div>
      </div>

      {/* ERD Diagram View */}
      {activeTab === 'erd' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-[#F4F5F7] dark:bg-[#18181C] rounded-xl border border-[#DFE1E6] dark:border-[#2A2A30] space-y-2">
              <div className="flex items-center gap-2 text-[var(--accent)] font-bold text-sm">
                <Database className="w-4 h-4" />
                <span>USER & AUTH</span>
              </div>
              <p className="text-xs text-[#5E6C84] dark:text-zinc-400">
                Accounts use scrypt password hashes. The server checks session cookies and project membership for access.
              </p>
            </div>

            <div className="p-4 bg-[#F4F5F7] dark:bg-[#18181C] rounded-xl border border-[#DFE1E6] dark:border-[#2A2A30] space-y-2">
              <div className="flex items-center gap-2 text-[var(--accent)] font-bold text-sm">
                <Layers className="w-4 h-4" />
                <span>PROJECT & ISSUE HIERARCHY</span>
              </div>
              <p className="text-xs text-[#5E6C84] dark:text-zinc-400">
                Projects have an owner and members. Issues can belong to a sprint and an epic within the same project.
              </p>
            </div>

            <div className="p-4 bg-[#F4F5F7] dark:bg-[#18181C] rounded-xl border border-[#DFE1E6] dark:border-[#2A2A30] space-y-2">
              <div className="flex items-center gap-2 text-[var(--accent)] font-bold text-sm">
                <ShieldCheck className="w-4 h-4" />
                <span>AUDIT LOG & WORKFLOW</span>
              </div>
              <p className="text-xs text-[#5E6C84] dark:text-zinc-400">
                Issue events include field changes, comments and links. Deleting an issue removes its events.
              </p>
            </div>
          </div>

          {/* Visual Architecture Flow Diagram */}
          <div className="p-6 bg-[#F4F5F7] dark:bg-[#121215] rounded-xl border border-[#DFE1E6] dark:border-[#222226] space-y-4">
            <div className="text-xs font-bold text-[#5E6C84] dark:text-zinc-400 uppercase tracking-wider">
              Full-Stack Application Flow Architecture
            </div>

            <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 bg-white dark:bg-[#18181C] rounded-lg border border-[#DFE1E6] dark:border-[#2A2A30] text-xs font-mono">
              <div className="p-3 bg-blue-50 dark:bg-[#222228] border border-blue-200 dark:border-[#2E2E36] rounded text-center w-full md:w-auto">
                <div className="font-bold text-[var(--accent)]">React 19 + Vite</div>
                <div className="text-[10px] text-[#5E6C84] dark:text-zinc-400">Tailwind CSS</div>
              </div>
              <div className="text-[#5E6C84] dark:text-zinc-500 font-bold">➔ REST / JSON ➔</div>
              <div className="p-3 bg-amber-50 dark:bg-[#222228] border border-amber-200 dark:border-[#2E2E36] rounded text-center w-full md:w-auto">
                <div className="font-bold text-amber-800 dark:text-amber-400">Express Node.js API</div>
                <div className="text-[10px] text-[#5E6C84] dark:text-zinc-400">Cookie sessions + Zod</div>
              </div>
              <div className="text-[#5E6C84] dark:text-zinc-500 font-bold">➔ node:sqlite ➔</div>
              <div className="p-3 bg-emerald-50 dark:bg-[#222228] border border-emerald-200 dark:border-[#2E2E36] rounded text-center w-full md:w-auto">
                <div className="font-bold text-emerald-800 dark:text-emerald-400">SQLite</div>
                <div className="text-[10px] text-[#5E6C84] dark:text-zinc-400">Local persistent volume</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Code Snippet Viewer Tabs */}
      {activeTab !== 'erd' && (
        <div className="flex-1 bg-[#121215] rounded-xl border border-[#27272A] p-4 font-mono text-xs overflow-x-auto relative">
          <button
            onClick={() => handleCopy(examples[activeTab])}
            className="absolute top-4 right-4 p-2 bg-[#1C1C20] hover:bg-[#27272A] text-zinc-300 rounded border border-[#2E2E36] transition flex items-center gap-1.5"
          >
            {copied ? <CheckCircle className="w-3.5 h-3.5 text-[var(--accent)]" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="text-[10px]">{copied ? 'Copied!' : 'Copy Code'}</span>
          </button>

          <pre className="mt-12 text-[var(--accent)]">{examples[activeTab]}</pre>
        </div>
      )}
    </div>
  );
};
