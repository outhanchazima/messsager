import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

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
    if (!confirm("Are you sure you want to clear all message history?")) return;

    try {
      const response = await fetch("/api/history", { method: "DELETE" });
      const data = await response.json();
      if (data.success) {
        setHistory([]);
        setStats({ total: 0, sent: 0, failed: 0 });
      }
    } catch (error) {
      console.error("Failed to clear history:", error);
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Message History</h1>
          <p className="text-gray-500 mt-1">View all sent and failed messages</p>
        </div>
        {history.length > 0 && (
          <Button variant="outline" onClick={clearHistory} className="text-red-600">
            Clear History
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{stats.total}</div>
            <div className="text-sm text-gray-500">Total Messages</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold text-green-600">{stats.sent}</div>
            <div className="text-sm text-gray-500">Sent Successfully</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold text-red-600">{stats.failed}</div>
            <div className="text-sm text-gray-500">Failed</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <Input
          placeholder="Search by phone, name, or message..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="max-w-md"
        />
        <div className="flex gap-1">
          <Button
            variant={statusFilter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setStatusFilter("all")}
          >
            All
          </Button>
          <Button
            variant={statusFilter === "sent" ? "default" : "outline"}
            size="sm"
            onClick={() => setStatusFilter("sent")}
          >
            Sent
          </Button>
          <Button
            variant={statusFilter === "failed" ? "default" : "outline"}
            size="sm"
            onClick={() => setStatusFilter("failed")}
          >
            Failed
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-8 text-gray-500">Loading history...</div>
      ) : history.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="text-4xl mb-4">📜</div>
            <h3 className="font-medium text-gray-900 mb-1">No message history</h3>
            <p className="text-gray-500 text-sm">
              Messages you send will appear here
            </p>
          </CardContent>
        </Card>
      ) : filteredHistory.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-gray-500">
            No messages match your search
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              Messages ({filteredHistory.length}
              {filteredHistory.length !== history.length &&
                ` of ${history.length}`}
              )
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y">
              {filteredHistory.map((item) => (
                <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            item.status === "sent" ? "bg-green-500" : "bg-red-500"
                          }`}
                        />
                        <span className="font-medium text-sm">
                          {item.contactName || item.phone}
                        </span>
                        {item.contactName && (
                          <span className="text-xs text-gray-500">
                            ({item.phone})
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                        {item.message}
                      </p>
                      {item.error && (
                        <p className="text-xs text-red-500 mt-1">
                          Error: {item.error}
                        </p>
                      )}
                    </div>
                    <div className="text-xs text-gray-400 whitespace-nowrap">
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
