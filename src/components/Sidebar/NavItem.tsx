import React, { useState, useEffect } from 'react';
import {
  Building2,
  ShoppingBag,
  ChefHat,
  Users,
  UserCheck,
  LayoutDashboard,
  Layers,
  Utensils,
  Settings,
  Calendar,
  ChevronDown,
  ChevronRight,
  Dot,
} from 'lucide-react';
import type { NavItemConfig, NavigationTab } from '../../config/navigationConfig';
import { Badge } from './Badge';

interface NavItemProps {
  item: NavItemConfig;
  activeTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  isCollapsed?: boolean;
}

const iconMap = {
  Building2,
  ShoppingBag,
  ChefHat,
  Users,
  UserCheck,
  LayoutDashboard,
  Layers,
  Utensils,
  Settings,
  Calendar,
};


export const NavItem: React.FC<NavItemProps> = ({
  item,
  activeTab,
  onSelectTab,
  isCollapsed = false,
}) => {
  const IconComponent = iconMap[item.iconName] || Building2;
  const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);

  // Check if activeTab belongs to any of this item's subItems
  const isSubItemActive = hasSubItems && item.subItems?.some((sub) => sub.id === activeTab);
  const isDirectActive = item.tabId === activeTab;
  const isActive = isDirectActive || isSubItemActive;

  // Expand accordion automatically if a child subItem is active
  const [isOpen, setIsOpen] = useState<boolean>(isSubItemActive || true);

  useEffect(() => {
    if (isSubItemActive) {
      setIsOpen(true);
    }
  }, [isSubItemActive]);

  const handleHeaderClick = () => {
    if (hasSubItems) {
      setIsOpen((prev) => !prev);
    } else if (item.tabId) {
      onSelectTab(item.tabId);
    }
  };

  return (
    <div className="mb-1">
      {/* Main Parent Nav Button */}
      <button
        type="button"
        id={`nav-item-${item.id}`}
        onClick={handleHeaderClick}
        aria-expanded={hasSubItems ? isOpen : undefined}
        title={isCollapsed ? item.label : undefined}
        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer select-none group ${
          isDirectActive
            ? 'bg-[#5C534E] text-white shadow-sm font-semibold'
            : isActive
            ? 'bg-[#EEE7E2] text-[#5C534E] font-semibold'
            : 'text-[#726761] hover:bg-[#F3EDE9] hover:text-[#2E2825]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <IconComponent
            className={`w-5 h-5 shrink-0 transition-colors ${
              isDirectActive
                ? 'text-white'
                : isActive
                ? 'text-[#5C534E]'
                : 'text-[#A3958D] group-hover:text-[#6F635D]'
            }`}
          />
          {!isCollapsed && (
            <span className="truncate whitespace-nowrap">{item.label}</span>
          )}
        </div>

        {!isCollapsed && (
          <div className="flex items-center gap-2 shrink-0 ml-2">
            {item.badge && (
              <Badge content={item.badge} type={item.badgeType || 'info'} />
            )}
            {hasSubItems && (
              <span className="text-[#AA9D95] group-hover:text-[#756962] transition-transform">
                {isOpen ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </span>
            )}
          </div>
        )}
      </button>

      {/* Sub Menu Items Accordion */}
      {hasSubItems && isOpen && !isCollapsed && (
        <div className="mt-1 ml-4 pl-3 border-l-2 border-[#E1D7D1] space-y-1">
          {item.subItems?.map((sub) => {
            const isSubActive = activeTab === sub.id;

            return (
              <button
                type="button"
                key={sub.id}
                id={`sub-nav-item-${sub.id}`}
                onClick={() => onSelectTab(sub.id)}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-sm transition-all duration-150 cursor-pointer ${
                  isSubActive
                    ? 'bg-[#EFE7E2] text-[#5C534E] font-semibold shadow-2xs'
                    : 'text-[#756A64] hover:bg-[#F3ECE8] hover:text-[#2E2825] font-normal'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Dot
                    className={`w-5 h-5 shrink-0 -ml-1 ${
                      isSubActive ? 'text-[#5C534E]' : 'text-[#C6BAB2]'
                    }`}
                  />
                  <span className="truncate whitespace-nowrap">{sub.label}</span>
                </div>
                {sub.badge && (
                  <Badge content={sub.badge} type={sub.badgeType || 'info'} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
