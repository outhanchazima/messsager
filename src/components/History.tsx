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
  MessageSquare 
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
          variant: "destructive",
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

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Message History
          </h1>
          <p className="text-muted-foreground mt-1">
            Track your campaigns and view delivery status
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-border/50 shadow-sm bg-card/50 backdrop-blur-sm">
          <CardContent className="pt-6 flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <MessageSquare className="h-6 w-6" />
            </div>
            <div>
              <div className="text-2xl font-bold">{stats.total}</div>
              <div className="text-sm text-muted-foreground">Total Messages</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50 shadow-sm bg-card/50 backdrop-blur-sm border-l-4 border-l-green-500">
          <CardContent className="pt-6 flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-green-500/10 flex items-center justify-center text-green-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <div className="text-2xl font-bold text-green-600">{stats.sent}</div>
              <div className="text-sm text-muted-foreground">Sent Successfully</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50 shadow-sm bg-card/50 backdrop-blur-sm border-l-4 border-l-red-500">
          <CardContent className="pt-6 flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-red-500/10 flex items-center justify-center text-red-600">
              <XCircle className="h-6 w-6" />
            </div>
            <div>
               <div className="text-2xl font-bold text-red-600">{stats.failed}</div>
               <div className="text-sm text-muted-foreground">Failed Deliveries</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
           <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
           <Input
            placeholder="Search by phone, name, or message..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-background/50"
          />
        </div>
        <div className="flex bg-muted p-1 rounded-lg self-start sm:self-auto">
          {(["all", "sent", "failed"] as const).map((s) => (
             <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                "px-3 py-1.5 text-sm font-medium rounded-md transition-all capitalize",
                statusFilter === s
                  ? "bg-background text-foreground shadow-sm" 
                  : "text-muted-foreground hover:text-foreground hover:bg-background/50"
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p>Loading history...</p>
        </div>
      ) : history.length === 0 ? (
        <Card className="border-dashed bg-muted/30">
          <CardContent className="py-16 flex flex-col items-center text-center gap-4">
             <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              <History className="h-8 w-8 text-primary" />
            </div>
            <div className="max-w-md">
              <h3 className="text-xl font-semibold mb-2">No message history</h3>
              <p className="text-muted-foreground">
                Your sent messages and campaign results will appear here. Start a new campaign to see data!
              </p>
            </div>
          </CardContent>
        </Card>
      ) : filteredHistory.length === 0 ? (
        <Card className="border-dashed bg-muted/10">
          <CardContent className="py-12 text-center text-muted-foreground">
            No messages match your search criteria. Try a different filter.
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <History className="h-5 w-5 text-primary" />
              Recent Activity ({filteredHistory.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {filteredHistory.map((item) => (
                <div key={item.id} className="p-4 hover:bg-muted/50 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        {item.status === "sent" ? (
                           <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                           <XCircle className="h-4 w-4 text-red-600" />
                        )}
                        <span className="font-semibold text-sm">
                          {item.contactName || item.phone}
                        </span>
                        {item.contactName && (
                          <span className="text-xs text-muted-foreground font-mono">
                            {item.phone}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-foreground/80 line-clamp-2 bg-muted/30 p-2 rounded-md border border-border/50">
                        {item.message}
                      </p>
                      {item.error && (
                        <p className="text-xs text-red-600 mt-2 bg-red-50 dark:bg-red-900/20 p-1 px-2 rounded w-fit">
                          Error: {item.error}
                        </p>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground whitespace-nowrap bg-secondary px-2 py-1 rounded">
                      {formatDate(item.sentAt)}
                    </div>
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
