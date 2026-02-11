import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  Send, 
  AlertCircle, 
  Activity, 
  ArrowRight,
  UserPlus,
  BarChart,
  Wifi,
  WifiOff,
  QrCode,
  TrendingUp,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Stats {
  totalSent: number;
  totalFailed: number;
  totalContacts: number;
  connectionStatus: string;
  lastSentAt?: string;
}

interface ConnectionStatus {
  status: "disconnected" | "connecting" | "connected" | "qr";
  qr?: string;
  message?: string;
}

interface DashboardProps {
  status: ConnectionStatus;
  onConnect: () => void;
  onDisconnect: () => void;
  onNavigate: (view: string) => void;
}

export function Dashboard({ status, onConnect, onDisconnect, onNavigate }: DashboardProps) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch("/api/whatsapp/stats");
        const data = await res.json();
        if (data.success) {
          setStats(data.stats);
        }
      } catch {}
    };

    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const statusConfig = {
    disconnected: { bg: "bg-gray-100 dark:bg-gray-800/50", dot: "bg-gray-400", text: "text-gray-600 dark:text-gray-400", label: "Offline" },
    connecting: { bg: "bg-amber-50 dark:bg-amber-900/20", dot: "bg-amber-400 animate-pulse", text: "text-amber-600 dark:text-amber-400", label: "Connecting..." },
    connected: { bg: "bg-emerald-50 dark:bg-emerald-900/20", dot: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400", label: "Online" },
    qr: { bg: "bg-blue-50 dark:bg-blue-900/20", dot: "bg-blue-500 animate-pulse", text: "text-blue-600 dark:text-blue-400", label: "Scan QR" },
  };

  const StatusIcon = {
    disconnected: WifiOff,
    connecting: Wifi,
    connected: Wifi,
    qr: QrCode,
  }[status.status] || WifiOff;

  const currentStatusConfig = statusConfig[status.status];

  const successRate = stats && (stats.totalSent + stats.totalFailed) > 0
    ? Math.round((stats.totalSent / (stats.totalSent + stats.totalFailed)) * 100)
    : 0;

  const statCards = [
    { label: "Contacts", value: stats?.totalContacts ?? 0, icon: Users, color: "text-primary", bgColor: "bg-primary/10", delay: "stagger-1" },
    { label: "Delivered", value: stats?.totalSent ?? 0, icon: Send, color: "text-emerald-600 dark:text-emerald-400", bgColor: "bg-emerald-500/10", delay: "stagger-2" },
    { label: "Failed", value: stats?.totalFailed ?? 0, icon: AlertCircle, color: "text-red-500 dark:text-red-400", bgColor: "bg-red-500/10", delay: "stagger-3" },
    { label: "Success Rate", value: `${successRate}%`, icon: TrendingUp, color: "text-blue-600 dark:text-blue-400", bgColor: "bg-blue-500/10", delay: "stagger-4" },
  ];

  return (
    <div className="flex flex-col gap-6 h-full">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 animate-fade-up">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            WhatsApp messaging overview & quick actions
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className={cn(
            "flex items-center gap-2.5 px-3.5 py-2 rounded-full border text-sm transition-colors",
            currentStatusConfig.bg
          )}>
            <span className="relative flex h-2.5 w-2.5">
              <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", currentStatusConfig.dot)} />
              <span className={cn("relative inline-flex rounded-full h-2.5 w-2.5", currentStatusConfig.dot)} />
            </span>
            <span className={cn("font-medium text-xs", currentStatusConfig.text)}>
              {currentStatusConfig.label}
            </span>
          </div>
          {status.status === "connected" && (
            <Button variant="ghost" size="sm" onClick={onDisconnect} className="text-xs text-muted-foreground hover:text-destructive h-8">
              Disconnect
            </Button>
          )}
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-6 pb-4">
        {/* Connection Card - Only show when attention needed */}
        {(status.status !== "connected") && (
          <Card className={cn(
            "overflow-hidden border-0 shadow-lg animate-fade-up",
            status.status === "qr" ? "bg-linear-to-br from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40" :
            status.status === "disconnected" ? "bg-linear-to-br from-gray-50 to-slate-50 dark:from-gray-900/40 dark:to-slate-900/40" :
            "bg-linear-to-br from-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-orange-950/40"
          )}>
            <CardContent className="py-6">
              {status.status === "qr" && status.qr ? (
                <div className="flex flex-col md:flex-row items-center gap-8">
                  <div className="relative group">
                    <div className="absolute -inset-2 bg-linear-to-r from-blue-500 to-indigo-500 rounded-2xl opacity-20 blur-lg group-hover:opacity-30 transition-opacity" />
                    <div className="relative p-2 bg-white rounded-2xl shadow-xl border">
                      <img src={status.qr} alt="WhatsApp QR Code" className="w-48 h-48 mix-blend-multiply" />
                    </div>
                  </div>
                  <div className="space-y-4 flex-1">
                    <div className="flex items-center gap-2.5">
                      <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                        <QrCode className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">Scan to Connect</h3>
                        <p className="text-xs text-muted-foreground">Link your WhatsApp account</p>
                      </div>
                    </div>
                    <ol className="list-none space-y-2.5 text-sm">
                      {["Open WhatsApp on your phone", "Tap Linked Devices", "Tap Link a Device", "Point your phone at this code"].map((step, i) => (
                        <li key={i} className="flex items-center gap-3 text-muted-foreground">
                          <span className="flex items-center justify-center h-6 w-6 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 text-xs font-bold shrink-0">
                            {i + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "h-12 w-12 rounded-xl flex items-center justify-center",
                      status.status === "disconnected" ? "bg-gray-200 dark:bg-gray-700" : "bg-amber-100 dark:bg-amber-900/40"
                    )}>
                      <StatusIcon className={cn(
                        "h-6 w-6",
                        status.status === "disconnected" ? "text-gray-500" : "text-amber-600 dark:text-amber-400"
                      )} />
                    </div>
                    <div>
                      <p className="font-medium text-sm">
                        {status.status === "disconnected" ? "Not connected to WhatsApp" : "Establishing connection..."}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {status.status === "disconnected" ? "Connect to start sending messages" : "Please wait..."}
                      </p>
                    </div>
                  </div>
                  {status.status === "disconnected" && (
                    <Button onClick={onConnect} className="shadow-md">
                      <Zap className="h-4 w-4 mr-2" />
                      Connect
                    </Button>
                  )}
                  {status.status === "connecting" && (
                    <Button disabled variant="secondary">
                      <div className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Connecting...
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Stats Grid */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat) => (
            <Card key={stat.label} className={cn("hover-lift border-border/50 animate-fade-up", stat.delay)}>
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center", stat.bgColor)}>
                    <stat.icon className={cn("h-5 w-5", stat.color)} />
                  </div>
                </div>
                <div>
                  <p className={cn("text-2xl sm:text-3xl font-bold tracking-tight animate-count-up", stat.color === "text-primary" ? "" : stat.color)}>
                    {stat.value}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 font-medium uppercase tracking-wider">
                    {stat.label}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="animate-fade-up stagger-5">
          <h2 className="text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-widest">Quick Actions</h2>
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-3">
            {[
              { id: "contacts", icon: Users, title: "Manage Contacts", desc: "Add or import contacts", color: "text-primary", bgColor: "bg-primary/10", hoverBg: "group-hover:bg-primary/15" },
              { id: "messages", icon: Send, title: "Send Message", desc: "Direct or bulk message", color: "text-emerald-600 dark:text-emerald-400", bgColor: "bg-emerald-500/10", hoverBg: "group-hover:bg-emerald-500/15" },
              { id: "groups", icon: UserPlus, title: "Create Group", desc: "Organize recipients", color: "text-blue-600 dark:text-blue-400", bgColor: "bg-blue-500/10", hoverBg: "group-hover:bg-blue-500/15" },
            ].map((action) => (
              <button
                key={action.id}
                onClick={() => onNavigate(action.id)}
                className="group flex items-center gap-4 p-4 rounded-xl border bg-card hover:bg-accent/50 transition-all text-left hover-lift"
              >
                <div className={cn(
                  "h-11 w-11 rounded-xl flex items-center justify-center shrink-0 transition-colors",
                  action.bgColor, action.hoverBg
                )}>
                  <action.icon className={cn("h-5 w-5", action.color)} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm">{action.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{action.desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground/0 group-hover:text-muted-foreground group-hover:translate-x-0.5 ml-auto shrink-0 transition-all" />
              </button>
            ))}
          </div>
        </div>

        {/* Last Activity */}
        {stats?.lastSentAt && (
          <div className="flex items-center gap-2.5 text-xs text-muted-foreground bg-card border rounded-xl px-4 py-3 animate-fade-up stagger-6">
            <Activity className="h-3.5 w-3.5 text-primary" />
            <span>Last message sent: <span className="font-medium text-foreground">{new Date(stats.lastSentAt).toLocaleString()}</span></span>
          </div>
        )}
      </div>
    </div>
  );
}
