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
  QrCode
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

  const statusColors = {
    disconnected: "bg-gray-400 text-gray-500",
    connecting: "bg-yellow-400 text-yellow-500 animate-pulse",
    connected: "bg-emerald-500 text-emerald-500",
    qr: "bg-blue-500 text-blue-500 animate-pulse",
  };

  const StatusIcon = {
    disconnected: WifiOff,
    connecting: Wifi,
    connected: Wifi,
    qr: QrCode,
  }[status.status] || WifiOff;

  const statusLabels = {
    disconnected: "Disconnected",
    connecting: "Connecting...",
    connected: "Online",
    qr: "Scan QR",
  };

  const successRate = stats && (stats.totalSent + stats.totalFailed) > 0
    ? Math.round((stats.totalSent / (stats.totalSent + stats.totalFailed)) * 100)
    : 0;

  return (
    <div className="flex flex-col gap-6 h-full animate-in fade-in duration-500">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            WhatsApp messaging overview
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-card px-3 py-1.5 rounded-full border text-sm">
            <span className={cn("relative flex h-2.5 w-2.5")}>
              <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", statusColors[status.status].split(' ')[0])} />
              <span className={cn("relative inline-flex rounded-full h-2.5 w-2.5", statusColors[status.status].split(' ')[0])} />
            </span>
            <span className="font-medium text-xs">{statusLabels[status.status]}</span>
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
            "border-l-4 overflow-hidden",
            status.status === "qr" ? "border-l-blue-500 bg-blue-50/50 dark:bg-blue-950/20" :
            status.status === "disconnected" ? "border-l-gray-400" : "border-l-yellow-400 bg-yellow-50/50 dark:bg-yellow-950/20"
          )}>
            <CardContent className="py-5">
              {status.status === "qr" && status.qr ? (
                <div className="flex flex-col md:flex-row items-center gap-6">
                  <div className="p-1.5 bg-white rounded-xl shadow-sm border shrink-0">
                    <img src={status.qr} alt="WhatsApp QR Code" className="w-44 h-44 mix-blend-multiply" />
                  </div>
                  <div className="space-y-3 flex-1">
                    <div className="flex items-center gap-2">
                      <QrCode className="h-5 w-5 text-blue-500" />
                      <h3 className="font-semibold">Scan to Connect</h3>
                    </div>
                    <ol className="list-decimal list-inside space-y-1.5 text-muted-foreground text-sm">
                      <li>Open WhatsApp on your phone</li>
                      <li>Tap <strong>Linked Devices</strong></li>
                      <li>Tap <strong>Link a Device</strong></li>
                      <li>Point your phone at this code</li>
                    </ol>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <StatusIcon className="h-5 w-5 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      {status.status === "disconnected"
                        ? "Not connected to WhatsApp Web."
                        : "Establishing connection..."}
                    </p>
                  </div>
                  {status.status === "disconnected" && (
                    <Button onClick={onConnect} size="sm">
                      Connect
                    </Button>
                  )}
                  {status.status === "connecting" && (
                    <Button disabled variant="secondary" size="sm">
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
          <Card className="bg-card">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                <Users className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-bold leading-none">{stats?.totalContacts ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-1">Contacts</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
                <Send className="h-5 w-5 text-emerald-600" />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-bold leading-none text-emerald-600">{stats?.totalSent ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-1">Sent</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0">
                <AlertCircle className="h-5 w-5 text-red-500" />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-bold leading-none text-red-600">{stats?.totalFailed ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-1">Failed</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
                <BarChart className="h-5 w-5 text-blue-500" />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-bold leading-none">{successRate}%</p>
                <p className="text-xs text-muted-foreground mt-1">Success Rate</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Quick Actions</h2>
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-3">
            <button
              onClick={() => onNavigate("contacts")}
              className="group flex items-center gap-4 p-4 rounded-xl border bg-card hover:bg-muted/50 transition-colors text-left"
            >
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="font-medium text-sm">Manage Contacts</p>
                <p className="text-xs text-muted-foreground">Add or import contacts</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground/0 group-hover:text-muted-foreground ml-auto shrink-0 transition-colors" />
            </button>

            <button
              onClick={() => onNavigate("messages")}
              className="group flex items-center gap-4 p-4 rounded-xl border bg-card hover:bg-muted/50 transition-colors text-left"
            >
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0 group-hover:bg-emerald-500/20 transition-colors">
                <Send className="h-5 w-5 text-emerald-600" />
              </div>
              <div className="min-w-0">
                <p className="font-medium text-sm">Send Message</p>
                <p className="text-xs text-muted-foreground">Direct or bulk message</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground/0 group-hover:text-muted-foreground ml-auto shrink-0 transition-colors" />
            </button>

            <button
              onClick={() => onNavigate("groups")}
              className="group flex items-center gap-4 p-4 rounded-xl border bg-card hover:bg-muted/50 transition-colors text-left"
            >
              <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0 group-hover:bg-blue-500/20 transition-colors">
                <UserPlus className="h-5 w-5 text-blue-600" />
              </div>
              <div className="min-w-0">
                <p className="font-medium text-sm">Create Group</p>
                <p className="text-xs text-muted-foreground">Organize recipients</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground/0 group-hover:text-muted-foreground ml-auto shrink-0 transition-colors" />
            </button>
          </div>
        </div>

        {/* Last Activity */}
        {stats?.lastSentAt && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground bg-card border rounded-lg px-4 py-3">
            <Activity className="h-3.5 w-3.5" />
            <span>Last message sent: {new Date(stats.lastSentAt).toLocaleString()}</span>
          </div>
        )}
      </div>
    </div>
  );
}
