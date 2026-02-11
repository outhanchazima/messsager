import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { useToast } from "./ui/use-toast";
import { 
  History, 
  Trash2, 
  Search, 
  CheckCircle2, 
  XCircle, 
  MessageSquare,
  Clock,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MessageHistoryItem {
  id: string;
  phone: string;
  contactName?: string;
  message: string;
  status: "sent" | "failed";
  error?: string;
  sentAt: string;
}

interface HistoryStats {
  total: number;
  sent: number;
  failed: number;
}

export function MessageHistory() {
  const { toast } = useToast();
  const [history, setHistory] = useState<MessageHistoryItem[]>([])
  const [stats, setStats] = useState<HistoryStats>({ total: 0, sent: 0, failed: 0 });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "sent" | "failed">("all");

  const fetchHistory = async () => {
    try {
      const response = await fetch("/api/history?limit=200");
      const data = await response.json();
      if (data.success) {
        setHistory(data.history);
        setStats(data.stats);
      }
    } catch (error) {
      console.error("Failed to fetch history:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const clearHistory = async () => {
    if (!confirm("Are you sure you want to clear all message history? This cannot be undone.")) return;

    try {
      const response = await fetch("/api/history", { method: "DELETE" });
      const data = await response.json();
      if (data.success) {
        setHistory([]);
        setStats({ total: 0, sent: 0, failed: 0 });
        toast({
          title: "History Cleared",
          description: "All message logs have been permanently deleted.",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to clear history",
      });
    }
  };

  const filteredHistory = history.filter((item) => {
    if (statusFilter !== "all" && item.status !== statusFilter) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        item.phone.toLowerCase().includes(query) ||
        item.contactName?.toLowerCase().includes(query) ||
        item.message.toLowerCase().includes(query)
      );
    }
    return true;
  });

  const successRate = stats.total > 0 ? Math.round((stats.sent / stats.total) * 100) : 0;

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const statCards = [
    {
      label: "Total Messages",
      value: stats.total,
      icon: MessageSquare,
      className: "text-primary",
      bgClassName: "bg-primary/10",
    },
    {
      label: "Delivered",
      value: stats.sent,
      icon: CheckCircle2,
      className: "text-emerald-600 dark:text-emerald-400",
      bgClassName: "bg-emerald-500/10",
    },
    {
      label: "Failed",
      value: stats.failed,
      icon: XCircle,
      className: "text-red-600 dark:text-red-400",
      bgClassName: "bg-red-500/10",
    },
    {
      label: "Success Rate",
      value: `${successRate}%`,
      icon: TrendingUp,
      className: successRate >= 80 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400",
      bgClassName: successRate >= 80 ? "bg-emerald-500/10" : "bg-amber-500/10",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Message History
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Track deliveries and view campaign results
          </p>
        </div>
        {history.length > 0 && (
          <Button 
            variant="outline" 
            onClick={clearHistory} 
            className="text-destructive hover:bg-destructive/10 hover:text-destructive gap-2 border-destructive/20"
          >
            <Trash2 className="h-4 w-4" /> Clear History
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 animate-fade-up stagger-1">
        {statCards.map((stat, i) => (
          <Card key={stat.label} className={cn("border-border/50 animate-fade-up", `stagger-${i + 1}`)}>
            <CardContent className="pt-5 pb-4 px-4 flex items-center gap-3">
              <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center shrink-0", stat.bgClassName)}>
                <stat.icon className={cn("h-5 w-5", stat.className)} />
              </div>
              <div className="min-w-0">
                <div className={cn("text-xl font-bold tabular-nums", stat.className)}>{stat.value}</div>
                <div className="text-[11px] text-muted-foreground font-medium">{stat.label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 animate-fade-up stagger-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by phone, name, or message..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex bg-muted/50 p-1 rounded-xl self-start sm:self-auto border border-border/50">
          {(["all", "sent", "failed"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                "px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all duration-200 capitalize",
                statusFilter === s
                  ? "bg-background text-foreground shadow-sm" 
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
          <p className="text-sm">Loading history...</p>
        </div>
      ) : history.length === 0 ? (
        <Card className="border-dashed border-2 bg-muted/10 animate-fade-up stagger-3">
          <CardContent className="py-20 flex flex-col items-center text-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Clock className="h-8 w-8 text-primary" />
            </div>
            <div className="max-w-sm">
              <h3 className="text-lg font-semibold mb-1.5">No message history</h3>
              <p className="text-sm text-muted-foreground">
                Your sent messages and campaign results will appear here once you start messaging.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : filteredHistory.length === 0 ? (
        <Card className="border-dashed border-2 bg-muted/10 animate-fade-up">
          <CardContent className="py-12 text-center">
            <p className="text-sm text-muted-foreground">No messages match your search criteria.</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden border-border/50 animate-fade-up stagger-3">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <History className="h-4 w-4 text-primary" />
              Recent Activity
              <span className="text-xs font-normal text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                {filteredHistory.length}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border/50">
              {filteredHistory.map((item, i) => (
                <div
                  key={item.id}
                  className={cn(
                    "px-5 py-3.5 hover:bg-muted/30 transition-colors",
                    i === 0 && "border-t border-border/50"
                  )}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1.5">
                        {item.status === "sent" ? (
                          <div className="h-5 w-5 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          </div>
                        ) : (
                          <div className="h-5 w-5 rounded-full bg-red-500/10 flex items-center justify-center shrink-0">
                            <XCircle className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
                          </div>
                        )}
                        <span className="font-semibold text-sm truncate">
                          {item.contactName || item.phone}
                        </span>
                        {item.contactName && (
                          <span className="text-[11px] text-muted-foreground font-mono shrink-0">
                            {item.phone}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-foreground/70 line-clamp-2 bg-muted/20 p-2.5 rounded-xl border border-border/30 ml-7">
                        {item.message}
                      </p>
                      {item.error && (
                        <p className="text-[11px] text-red-600 dark:text-red-400 mt-1.5 ml-7 bg-red-500/8 dark:bg-red-500/15 px-2.5 py-1 rounded-lg w-fit font-medium">
                          {item.error}
                        </p>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground whitespace-nowrap font-medium shrink-0 mt-0.5">
                      {formatDate(item.sentAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
