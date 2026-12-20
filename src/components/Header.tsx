import React, { useState } from 'react';
import {
  Layout,
  Plus,
  Search,
  CheckSquare,
  BarChart2,
  FolderGit2,
  FileCode2,
  Terminal,
  User as UserIcon,
  Bell,
  Sparkles,
  ChevronDown,
  Layers,
  Zap,
  Sun,
  Moon,
  LogOut,
  Menu
} from 'lucide-react';
import { Project, User } from '../types';
import { VectrLogo } from './VectrLogo';

interface HeaderProps {
  currentProject: Project | null;
  projects: Project[];
  onSelectProject: (proj: Project) => void;
  currentUser: User;
  users: User[];
  onSelectUser: (user: User) => void;
  activeView: 'board' | 'backlog' | 'epics' | 'analytics' | 'api-docs' | 'architecture';
  setActiveView: (view: 'board' | 'backlog' | 'epics' | 'analytics' | 'api-docs' | 'architecture') => void;
  onOpenCreateIssue: () => void;
  onOpenCreateProject: () => void;
  onLogout: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentProject,
  projects,
  onSelectProject,
  currentUser,
  users,
  onSelectUser,
  activeView,
  setActiveView,
  onOpenCreateIssue,
  onOpenCreateProject,
  onLogout,
  searchQuery,
  setSearchQuery,
  isDarkMode,
  onToggleDarkMode,
  isSidebarOpen = true,
  onToggleSidebar,
}) => {
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  return (
    <header id="vectr-top-header" className={`${isDarkMode ? 'bg-[#111113] text-white border-[#222225]' : 'bg-white text-[#172B4D] border-[#DFE1E6]'} border-b sticky top-0 z-40 shadow-sm shrink-0 transition-colors duration-200`}>
      <div className="max-w-full px-4 min-h-[3.75rem] py-1.5 flex items-center justify-between gap-4">
        {/* Left Section: Logo & Project Switcher */}
        <div className="flex items-center gap-4">
          {/* Logo & Toggle Option Column */}
          <div className="flex flex-col items-start justify-center gap-1">
            <div className="flex items-center gap-2 font-bold select-none cursor-pointer" onClick={() => setActiveView('board')}>
              <VectrLogo size={24} isDarkMode={isDarkMode} className="shrink-0 transition-transform hover:scale-105" />
              <span className={`hidden sm:inline font-extrabold text-xl tracking-tight ${isDarkMode ? 'text-white' : 'text-zinc-900'}`}>
                Vectr.
              </span>
              <span className={`text-[9px] font-extrabold uppercase tracking-widest px-1.5 py-0.5 rounded border ${isDarkMode ? 'bg-[#1D1D21] text-[#CCFF00] border-[#2E2E36]' : 'bg-zinc-100 text-zinc-700 border-zinc-200'}`}>
                Enterprise
              </span>
            </div>

            {/* 3-line Toggle Sidebar Button placed directly below the logo */}
            {onToggleSidebar && (
              <button
                onClick={onToggleSidebar}
                id="sidebar-toggle-button"
                className={`p-1 rounded transition-colors flex items-center justify-center border ${
                  isDarkMode
                    ? 'bg-[#18181C] text-zinc-300 border-[#2A2A30] hover:bg-[#24242A] hover:text-[#CCFF00]'
                    : 'bg-zinc-100 text-zinc-700 border-zinc-200 hover:bg-zinc-200 hover:text-zinc-900'
                }`}
                title={isSidebarOpen ? "Hide Sidebar" : "Show Sidebar"}
                aria-label="Toggle Sidebar"
              >
                <Menu className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            )}
          </div>

            {/* Project Dropdown */}
          <div className="relative">
            <button
              id="header-project-selector"
              onClick={() => setShowProjectDropdown(!showProjectDropdown)}
              className={`flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition border ${
                isDarkMode 
                  ? 'bg-[#18181B] text-zinc-200 border-[#27272A] hover:bg-[#222226]' 
                  : 'bg-zinc-100/70 text-zinc-800 border-zinc-200/90 hover:bg-zinc-200/80'
              }`}
            >
              <span className="text-base sm:text-lg">{currentProject ? currentProject.icon : '⚡'}</span>
              <span className="max-w-[70px] xs:max-w-[100px] sm:max-w-[140px] truncate font-semibold">
                {currentProject ? currentProject.name : 'No Projects'}
              </span>
              {currentProject && (
                <span className={`hidden md:inline text-xs font-mono ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>
                  ({currentProject.key})
                </span>
              )}
              <ChevronDown className={`w-3.5 h-3.5 ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`} />
            </button>

            {showProjectDropdown && (
              <div className={`absolute top-full left-0 mt-1 w-60 sm:w-64 rounded-xl shadow-2xl border py-1.5 z-50 ${
                isDarkMode ? 'bg-[#141416] text-white border-[#2A2A30]' : 'bg-white text-zinc-900 border-zinc-200'
              }`}>
                <div className={`px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>
                  Your Workspace Projects
                </div>
                {projects.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-zinc-400 italic">No projects created yet.</div>
                ) : (
                  projects.map((proj) => (
                    <button
                      key={proj.id}
                      onClick={() => {
                        onSelectProject(proj);
                        setShowProjectDropdown(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2.5 transition ${
                        currentProject && proj.id === currentProject.id 
                          ? (isDarkMode ? 'bg-[#222228] font-semibold text-[#CCFF00]' : 'bg-zinc-100 font-semibold text-zinc-900')
                          : (isDarkMode ? 'hover:bg-[#1A1A1E] text-zinc-200' : 'hover:bg-zinc-50 text-zinc-800')
                      }`}
                    >
                      <span className="text-base">{proj.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="truncate font-medium">{proj.name}</div>
                        <div className={`text-xs font-mono ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>{proj.key} • {proj.category}</div>
                      </div>
                    </button>
                  ))
                )}

                <div className={`pt-1 mt-1 border-t px-2 ${isDarkMode ? 'border-[#222226]' : 'border-zinc-200'}`}>
                  <button
                    onClick={() => {
                      setShowProjectDropdown(false);
                      onOpenCreateProject();
                    }}
                    className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
                      isDarkMode 
                        ? 'text-[#CCFF00] hover:bg-[#1C1C20]' 
                        : 'text-zinc-900 hover:bg-zinc-100'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create New Project</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Quick Create Issue Button */}
          <button
            id="header-create-issue-btn"
            onClick={onOpenCreateIssue}
            className={`flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 rounded-lg font-bold text-xs sm:text-sm shadow-sm transition active:scale-95 ${
              isDarkMode 
                ? 'bg-[#CCFF00] hover:bg-[#B8E600] text-black' 
                : 'bg-zinc-900 hover:bg-zinc-800 text-white'
            }`}
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
            <span className="hidden xs:inline">Create</span>
          </button>
        </div>

        {/* Center Section: Navigation View Tabs (Desktop) */}
        <nav className={`hidden lg:flex items-center gap-1 text-sm font-medium p-1 rounded-full border ${
          isDarkMode ? 'bg-[#18181C] border-[#27272A]' : 'bg-zinc-100/80 border-zinc-200/80'
        }`}>
          {[
            { id: 'board', label: 'Kanban Board', icon: Layout },
            { id: 'backlog', label: 'Backlog', icon: CheckSquare },
            { id: 'epics', label: 'Roadmap & Epics', icon: Layers },
            { id: 'analytics', label: 'Reports', icon: BarChart2 },
            { id: 'api-docs', label: 'Swagger API', icon: Terminal },
            { id: 'architecture', label: 'Architecture Hub', icon: FileCode2 }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeView === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveView(tab.id as any)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition rounded-full ${
                  isDarkMode
                    ? isActive
                      ? 'bg-white text-black font-extrabold shadow-xs'
                      : 'text-zinc-400 hover:text-white hover:bg-[#27272A]'
                    : isActive
                      ? 'bg-zinc-900 text-white font-extrabold shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Section: Search, Theme Toggle, Notification & User Profile Switcher */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Global Search Bar */}
          <div className="group relative w-20 xs:w-32 sm:w-44 focus-within:w-28 xs:focus-within:w-40 sm:focus-within:w-56 transition-all duration-200">
            <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`} />
            <input
              type="search"
              aria-label="Search issues"
              aria-describedby="issue-search-help"
              placeholder="Search issues"
              onKeyDown={event => {
                if (event.key === 'Escape') setSearchQuery('');
              }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full h-8 sm:h-9 text-xs rounded-full pl-7 sm:pl-8 pr-2.5 border focus:outline-none transition ${
                isDarkMode 
                  ? 'bg-[#18181C] text-white placeholder-zinc-500 border-[#2A2A30] focus:border-[#CCFF00]' 
                  : 'bg-zinc-100 text-zinc-900 placeholder-zinc-400 border-zinc-200 focus:bg-white focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400'
              }`}
            />
            <span id="issue-search-help" className={`hidden group-focus-within:block absolute right-0 top-full mt-1 w-56 p-3 rounded-lg text-xs leading-5 shadow-lg border z-50 ${isDarkMode ? 'bg-zinc-900 border-zinc-700 text-zinc-200' : 'bg-white border-zinc-200 text-zinc-800'}`}>
              Combine keywords with filters like <code>type:bug priority:high status:in-progress label:api assignee:me</code>. Press Escape to clear.
            </span>
          </div>

          {/* Dark / Light Theme Toggle Button */}
          <button
            id="header-theme-toggle-btn"
            onClick={onToggleDarkMode}
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full transition flex items-center justify-center border shrink-0 ${
              isDarkMode 
                ? 'bg-[#1C1C20] border-[#2E2E34] text-[#CCFF00] hover:bg-[#27272D]' 
                : 'bg-zinc-100 border-zinc-200 text-zinc-800 hover:bg-zinc-200/80'
            }`}
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Theme"
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Notification Toggle Button */}
          <button
            id="header-notifications-btn"
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full transition flex items-center justify-center border shrink-0 relative ${
              isDarkMode 
                ? 'bg-[#1C1C20] border-[#2E2E34] text-zinc-300 hover:bg-[#27272D] hover:text-white' 
                : 'bg-zinc-100 border-zinc-200 text-zinc-700 hover:bg-zinc-200/80 hover:text-zinc-900'
            }`}
            title="Notifications"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className={`absolute top-1.5 right-1.5 w-2 h-2 bg-[#CCFF00] rounded-full ring-2 ${isDarkMode ? 'ring-[#111113]' : 'ring-white'}`} />
          </button>

          {/* User Profile Switcher */}
          <div className="relative shrink-0">
            <button
              id="header-user-switcher"
              onClick={() => setShowUserDropdown(!showUserDropdown)}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full transition flex items-center justify-center border overflow-hidden ${
                isDarkMode 
                  ? 'bg-[#1C1C20] border-[#2E2E34] hover:border-[#CCFF00]' 
                  : 'bg-zinc-100 border-zinc-300 hover:border-zinc-500'
              }`}
              title={`Logged in as ${currentUser.name}`}
              aria-label="User account switcher"
            >
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-full h-full object-cover"
              />
            </button>

            {showUserDropdown && (
              <div className={`absolute top-full right-0 mt-1 w-64 rounded-xl shadow-2xl border py-2 z-50 ${
                isDarkMode ? 'bg-[#141416] text-white border-[#2A2A30]' : 'bg-white text-zinc-900 border-zinc-200'
              }`}>
                <div className={`px-3 py-1 border-b pb-2 mb-1 ${isDarkMode ? 'border-[#27272A]' : 'border-zinc-200'}`}>
                  <div className={`text-xs font-medium ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>Active Account</div>
                  <div className="font-bold text-sm text-zinc-900 dark:text-white">{currentUser.name}</div>
                  <div className={`text-xs font-mono ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>{currentUser.email}</div>
                  <div className={`mt-1 inline-block text-[10px] px-1.5 py-0.5 rounded font-semibold border ${
                    isDarkMode ? 'bg-[#222228] text-[#CCFF00] border-[#2E2E36]' : 'bg-zinc-100 text-zinc-800 border-zinc-200'
                  }`}>
                    {currentUser.role} • {currentUser.department}
                  </div>
                </div>

                <div className={`px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>
                  Switch Active User Persona
                </div>
                {users.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => {
                      onSelectUser(u);
                      setShowUserDropdown(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs flex items-center gap-2 transition ${
                      u.id === currentUser.id 
                        ? (isDarkMode ? 'bg-[#222228] font-semibold text-[#CCFF00]' : 'bg-zinc-100 font-semibold text-zinc-900')
                        : (isDarkMode ? 'hover:bg-[#1A1A1E] text-zinc-200' : 'hover:bg-zinc-50 text-zinc-800')
                    }`}
                  >
                    <img src={u.avatar} alt={u.name} className="w-5 h-5 rounded-full object-cover" />
                    <div>
                      <div className="truncate font-medium">{u.name}</div>
                      <div className={`text-[10px] ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>{u.role}</div>
                    </div>
                  </button>
                ))}

                <div className={`pt-1 mt-1 border-t px-2 ${isDarkMode ? 'border-[#222226]' : 'border-zinc-200'}`}>
                  <button
                    onClick={() => {
                      setShowUserDropdown(false);
                      onLogout();
                    }}
                    className="w-full py-1.5 px-3 rounded-lg text-xs font-bold transition flex items-center gap-2 text-rose-500 hover:bg-rose-500/10"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Log Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile/Tablet View Navigation Tab Bar */}
      <div className={`lg:hidden px-3 py-1.5 border-t flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none text-xs font-medium ${
        isDarkMode ? 'bg-[#141417] border-[#222226]' : 'bg-zinc-50 border-zinc-200'
      }`}>
        {[
          { id: 'board', label: 'Kanban', icon: Layout },
          { id: 'backlog', label: 'Backlog', icon: CheckSquare },
          { id: 'epics', label: 'Roadmap', icon: Layers },
          { id: 'analytics', label: 'Reports', icon: BarChart2 },
          { id: 'api-docs', label: 'Swagger', icon: Terminal },
          { id: 'architecture', label: 'Architecture', icon: FileCode2 }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeView === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveView(tab.id as any)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full whitespace-nowrap text-[11px] font-semibold transition shrink-0 ${
                isDarkMode
                  ? isActive
                    ? 'bg-[#CCFF00] text-black font-extrabold shadow-2xs'
                    : 'text-zinc-400 hover:text-white bg-[#1C1C20]'
                  : isActive
                    ? 'bg-zinc-900 text-white font-extrabold shadow-2xs'
                    : 'text-zinc-600 hover:text-zinc-900 bg-zinc-200/70'
              }`}
            >
              <Icon className="w-3 h-3" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
};
