import { useState } from "react";
import {
  LayoutDashboard,
  Users,
  UsersRound,
  FileText,
  Send,
  History,
  MessageSquare,
  PanelLeftClose,
  PanelLeft,
  Wifi,
  WifiOff,
  Loader,
  QrCode,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ThemeToggle";

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  connectionStatus: string;
}

const navItems = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    section: "overview",
  },
  {
    id: "contacts",
    label: "Contacts",
    icon: Users,
    section: "manage",
  },
  {
    id: "groups",
    label: "Groups",
    icon: UsersRound,
    section: "manage",
  },
  {
    id: "templates",
    label: "Templates",
    icon: FileText,
    section: "manage",
  },
  {
    id: "messages",
    label: "Send Messages",
    icon: Send,
    section: "actions",
  },
  {
    id: "history",
    label: "History",
    icon: History,
    section: "actions",
  },
];

const sections = [
  { key: "overview", label: "Overview" },
  { key: "manage", label: "Manage" },
  { key: "actions", label: "Actions" },
];

export function Sidebar({ currentView, onNavigate, connectionStatus }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  const statusConfig = {
    disconnected: { color: "text-muted-foreground", icon: WifiOff, label: "Offline", dot: "bg-gray-400" },
    connecting: { color: "text-amber-500", icon: Loader, label: "Connecting", dot: "bg-amber-400 animate-pulse" },
    connected: { color: "text-emerald-500", icon: Wifi, label: "Connected", dot: "bg-emerald-500" },
    qr: { color: "text-blue-500", icon: QrCode, label: "Scan QR", dot: "bg-blue-500 animate-pulse" },
  } as const;

  type StatusKey = keyof typeof statusConfig;
  const key = (connectionStatus in statusConfig ? connectionStatus : "disconnected") as StatusKey;
  const currentStatus = statusConfig[key];
  const CurrentStatusIcon = currentStatus.icon;

  return (
    <aside
      className={cn(
        "flex h-full flex-col border-r bg-card/80 backdrop-blur-xl transition-all duration-300 ease-in-out shrink-0 relative z-10",
        collapsed ? "w-17" : "w-64"
      )}
    >
      {/* Header */}
      <div className={cn(
        "flex items-center border-b h-16 shrink-0 transition-all duration-300",
        collapsed ? "justify-center px-2" : "px-5 gap-3"
      )}>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-primary/80 text-primary-foreground shadow-md shadow-primary/20">
          <MessageSquare className="h-4.5 w-4.5" />
        </div>
        {!collapsed && (
          <div className="flex flex-col min-w-0 overflow-hidden">
            <span className="font-bold text-sm tracking-tight truncate">Messenger</span>
            <span className={cn("text-[11px] font-medium truncate transition-colors", currentStatus.color)}>
              {currentStatus.label}
            </span>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-4">
        {sections.map(({ key, label }) => {
          const items = navItems.filter((item) => item.section === key);
          if (items.length === 0) return null;

          return (
            <div key={key} className="mb-2">
              {!collapsed && (
                <div className="px-4 py-2">
                  <span className="text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-[0.15em]">
                    {label}
                  </span>
                </div>
              )}
              {collapsed && <div className="my-1" />}
              <div className={cn("space-y-1", collapsed ? "px-2" : "px-3")}>
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentView === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => onNavigate(item.id)}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-200 relative w-full",
                        collapsed ? "h-10 justify-center" : "h-10 px-3",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground"
                      )}
                    >
                      <Icon className={cn("h-4.5 w-4.5 shrink-0 transition-colors", isActive && "text-primary-foreground")} />
                      {!collapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="shrink-0 border-t bg-card/50">
        {/* Connection status */}
        <div className={cn(
          "flex items-center gap-3 border-b px-4 py-3",
          collapsed && "justify-center px-2"
        )}>
          <div className="relative shrink-0">
            <CurrentStatusIcon className={cn("h-4 w-4 transition-colors", currentStatus.color, connectionStatus === "connecting" && "animate-spin")} />
          </div>
          {!collapsed && (
            <div className="flex items-center gap-2 min-w-0">
              <span className={cn("h-2 w-2 rounded-full shrink-0 transition-colors", currentStatus.dot)} />
              <span className="text-xs text-muted-foreground truncate">{currentStatus.label}</span>
            </div>
          )}
        </div>

        {/* Theme toggle */}
        <div className={cn("border-b", collapsed ? "px-2 py-2" : "px-3 py-2")}>
          <ThemeToggle collapsed={collapsed} />
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            "flex items-center gap-3 w-full text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-all duration-200",
            collapsed ? "justify-center px-2 py-3" : "px-4 py-3"
          )}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeft className="h-4 w-4 shrink-0" />
          ) : (
            <>
              <PanelLeftClose className="h-4 w-4 shrink-0" />
              <span className="text-xs">Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
