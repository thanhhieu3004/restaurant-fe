import React, { useState, useMemo } from 'react';
import {
  UtensilsCrossed,
  ChevronsLeft,
  ChevronsRight,
  Store,
  ChevronDown,
  Search,
  LogOut,
  ShieldCheck,
  ChefHat,
  Utensils,
  X,
} from 'lucide-react';

import { filterNavigationByRole } from '../../config/navigationConfig';
import type { NavigationTab } from '../../config/navigationConfig';
import { useAuth } from '../../context/AuthContext';
import { NavItem } from './NavItem';

interface SidebarProps {
  activeTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const { user, logout } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [selectedBranch, setSelectedBranch] = useState<string>(
    user?.restaurantName || 'Chi nhánh Hoàng Cầu'
  );
  const [isBranchDropdownOpen, setIsBranchDropdownOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const branches = [
    'Chi nhánh Hoàng Cầu',
    'Chi nhánh Phan Chu Trinh',
    'Chi nhánh Nguyễn Văn Cừ',
  ];

  // Filter navigation items based on logged in user's role
  const roleFilteredNavigation = useMemo(() => {
    if (!user?.role) return [];
    return filterNavigationByRole(user.role);
  }, [user?.role]);

  const handleSelectBranch = (branch: string) => {
    setSelectedBranch(branch);
    setIsBranchDropdownOpen(false);
  };

  const getRoleIcon = () => {
    if (user?.role === 'ADMIN') return <ShieldCheck className="w-3.5 h-3.5 text-purple-600 inline shrink-0" />;
    if (user?.role === 'KITCHEN') return <ChefHat className="w-3.5 h-3.5 text-amber-600 inline shrink-0" />;
    return <Utensils className="w-3.5 h-3.5 text-emerald-600 inline shrink-0" />;
  };

  const getRoleBadgeStyle = () => {
    if (user?.role === 'ADMIN') return 'bg-purple-100 text-purple-800 border-purple-200';
    if (user?.role === 'KITCHEN') return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        id="admin-sidebar"
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-white border-r border-slate-200 flex flex-col transition-all duration-300 shadow-sm shrink-0 ${
          isCollapsed ? 'w-20' : 'w-72'
        } ${
          isMobileOpen
            ? 'translate-x-0'
            : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Header / Brand Logo */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-slate-900 text-base leading-tight truncate tracking-tight">
                  RestaurantOS
                </span>
                <span className="text-xs text-slate-500 font-medium truncate">
                  Hệ thống Quản lý Nhà hàng
                </span>
              </div>
            )}
          </div>

          {/* Mobile close button */}
          <button
            type="button"
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            onClick={onCloseMobile}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Branch Selector Dropdown */}
        {!isCollapsed && (
          <div className="p-3 border-b border-slate-100 relative shrink-0">
            <label className="text-[11px] font-semibold text-slate-400 tracking-wider uppercase mb-1 px-1 block">
              Cơ sở hoạt động
            </label>
            <button
              type="button"
              id="branch-selector-button"
              onClick={() => setIsBranchDropdownOpen((prev) => !prev)}
              className="w-full flex items-center justify-between px-3 py-2 bg-slate-50 hover:bg-slate-100/80 border border-slate-200/80 rounded-lg text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Store className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">{selectedBranch}</span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
            </button>

            {isBranchDropdownOpen && (
              <div className="absolute left-3 right-3 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-20 py-1 divide-y divide-slate-100">
                {branches.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => handleSelectBranch(b)}
                    className={`w-full text-left px-3 py-2 text-xs transition-colors flex items-center justify-between cursor-pointer ${
                      selectedBranch === b
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{b}</span>
                    {selectedBranch === b && (
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Search Input Filter for Quick Navigation */}
        {!isCollapsed && (
          <div className="px-3 pt-3 pb-1 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Tìm nhanh menu..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>
          </div>
        )}

        {/* Navigation Items Scroll Area (Filtered by Role) */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {roleFilteredNavigation.map((group, groupIdx) => {
            // Filter by search query if needed
            const filteredItems = group.items.filter((item) => {
              if (!searchQuery) return true;
              const matchParent = item.label
                .toLowerCase()
                .includes(searchQuery.toLowerCase());
              const matchSub = item.subItems?.some((sub) =>
                sub.label.toLowerCase().includes(searchQuery.toLowerCase())
              );
              return matchParent || matchSub;
            });

            if (filteredItems.length === 0) return null;

            return (
              <div key={groupIdx} className="space-y-1">
                {group.groupName && !isCollapsed && (
                  <h3 className="px-3 text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-2">
                    {group.groupName}
                  </h3>
                )}
                {filteredItems.map((item) => (
                  <NavItem
                    key={item.id}
                    item={item}
                    activeTab={activeTab}
                    onSelectTab={(tab) => {
                      onSelectTab(tab);
                      if (isMobileOpen && onCloseMobile) {
                        onCloseMobile();
                      }
                    }}
                    isCollapsed={isCollapsed}
                  />
                ))}
              </div>
            );
          })}
        </div>

        {/* Footer Admin User Info & Collapse Switcher */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/50 shrink-0 space-y-2">
          {/* User Profile Card */}
          <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
            <div className="flex items-center gap-2.5 min-w-0">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  className="w-8 h-8 rounded-full object-cover shrink-0 ring-2 ring-blue-500/20"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-xs shrink-0 ring-2 ring-blue-500/20">
                  {user?.fullName ? user.fullName.substring(0, 2).toUpperCase() : 'US'}
                </div>
              )}

              {!isCollapsed && (
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-semibold text-slate-900 truncate">
                    {user?.fullName || 'Nhân viên'}
                  </span>
                  <div className="flex items-center gap-1 mt-0.5">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded border ${getRoleBadgeStyle()}`}
                    >
                      {getRoleIcon()}
                      <span>{user?.role}</span>
                    </span>
                  </div>
                </div>
              )}
            </div>

            {!isCollapsed && (
              <button
                type="button"
                title="Đăng xuất"
                onClick={logout}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer ml-1 shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Desktop Collapse Toggle */}
          <button
            type="button"
            id="sidebar-collapse-toggle"
            onClick={() => setIsCollapsed((prev) => !prev)}
            className="hidden lg:flex w-full items-center justify-center gap-2 py-1.5 px-3 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            {isCollapsed ? (
              <ChevronsRight className="w-4 h-4 text-slate-600" />
            ) : (
              <>
                <ChevronsLeft className="w-4 h-4 text-slate-600" />
                <span>Thu gọn menu</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
};
