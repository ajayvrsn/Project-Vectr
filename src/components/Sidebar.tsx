import React from 'react';
import {
  Layout,
  CheckSquare,
  Layers,
  BarChart2,
  Settings,
  FolderGit2,
  Terminal,
  FileCode2,
  GitPullRequest,
  Users,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { Project } from '../types';

interface SidebarProps {
  currentProject: Project | null;
  activeView: 'board' | 'backlog' | 'epics' | 'analytics' | 'api-docs' | 'architecture';
  setActiveView: (view: 'board' | 'backlog' | 'epics' | 'analytics' | 'api-docs' | 'architecture') => void;
  isDarkMode?: boolean;
  onCloseSidebar?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentProject, activeView, setActiveView, isDarkMode = false, onCloseSidebar }) => {
  const handleNavClick = (view: 'board' | 'backlog' | 'epics' | 'analytics' | 'api-docs' | 'architecture') => {
    setActiveView(view);
    if (onCloseSidebar) {
      onCloseSidebar();
    }
  };

  return (
    <aside id="vectr-sidebar" className={`w-full h-full border-r flex flex-col shrink-0 select-none p-4 transition-colors duration-200 overflow-y-auto ${
      isDarkMode ? 'bg-[#0E0E10] border-[#1F1F23] text-zinc-100' : 'bg-[#FAFAFA] border-zinc-200/90 text-zinc-900'
    }`}>
      {/* Project Header Info */}
      <div className={`flex items-center space-x-3 mb-6 pb-4 border-b ${isDarkMode ? 'border-[#1F1F23]' : 'border-zinc-200'}`}>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg shadow-xs shrink-0 ${
          isDarkMode ? 'bg-[#18181C] text-[#CCFF00] border border-[#2E2E36]' : 'bg-zinc-900 text-white'
        }`}>
          {currentProject ? currentProject.icon : '⚡'}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className={`text-sm font-bold truncate ${isDarkMode ? 'text-white' : 'text-zinc-900'}`}>
            {currentProject ? currentProject.name : 'No Active Project'}
          </h2>
          <p className={`text-xs ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>
            {currentProject ? `Software project (${currentProject.key})` : 'Workspace'}
          </p>
        </div>
      </div>

      {/* Main Navigation Menu */}
      <div className="flex-1 overflow-y-auto space-y-6">
        <div>
          <div className={`text-[11px] font-bold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>
            Planning
          </div>
          <nav className="space-y-1">
            {[
              { id: 'board', label: 'Board', icon: Layout },
              { id: 'backlog', label: 'Backlog', icon: CheckSquare },
              { id: 'epics', label: 'Roadmap', icon: Layers },
              { id: 'analytics', label: 'Reports', icon: BarChart2 }
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id as any)}
                  className={`w-full flex items-center gap-3 p-2 rounded-lg text-sm cursor-pointer transition-colors ${
                    isActive
                      ? isDarkMode
                        ? 'bg-[#1C1C22] text-[#CCFF00] font-bold border-l-2 border-[#CCFF00]'
                        : 'bg-zinc-900 text-white font-bold shadow-xs'
                      : isDarkMode
                        ? 'text-zinc-400 hover:bg-[#18181C] hover:text-white'
                        : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="flex-1 text-left">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div>
          <div className={`text-[11px] font-bold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>
            Development & Specs
          </div>
          <nav className="space-y-1">
            {[
              { id: 'api-docs', label: 'Swagger API', icon: Terminal },
              { id: 'architecture', label: 'Architecture', icon: FileCode2 }
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id as any)}
                  className={`w-full flex items-center gap-3 p-2 rounded-lg text-sm cursor-pointer transition-colors ${
                    isActive
                      ? isDarkMode
                        ? 'bg-[#1C1C22] text-[#CCFF00] font-bold border-l-2 border-[#CCFF00]'
                        : 'bg-zinc-900 text-white font-bold shadow-xs'
                      : isDarkMode
                        ? 'text-zinc-400 hover:bg-[#18181C] hover:text-white'
                        : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="flex-1 text-left">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div>
          <div className={`text-[11px] font-bold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>
            Settings
          </div>
          <div className="space-y-1">
            <div className={`flex items-center gap-3 p-2 text-sm rounded-lg cursor-pointer transition-colors ${
              isDarkMode ? 'text-zinc-400 hover:bg-[#18181C] hover:text-white' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
            }`}>
              <Users className="w-4 h-4" />
              <span>Team Access</span>
            </div>
            <div className={`flex items-center gap-3 p-2 text-sm rounded-lg cursor-pointer transition-colors ${
              isDarkMode ? 'text-zinc-400 hover:bg-[#18181C] hover:text-white' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
            }`}>
              <ShieldCheck className="w-4 h-4" />
              <span>Permissions</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Info Badge */}
      <div className={`mt-auto pt-4 border-t text-xs flex items-center justify-between ${
        isDarkMode ? 'border-[#1F1F23] text-zinc-400' : 'border-zinc-200 text-zinc-500'
      }`}>
        <span>Enterprise Project</span>
        <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-[#CCFF00] animate-pulse" title="Backend Live" />
      </div>
    </aside>
  );
};
