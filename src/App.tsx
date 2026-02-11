import { useState, useEffect, useCallback } from "react";
import { Sidebar } from "@/components/Sidebar";
import { Dashboard } from "@/components/Dashboard";
import { Contacts } from "@/components/Contacts";
import { Messages } from "@/components/Messages";
import { Templates } from "@/components/Templates";
import { Groups } from "@/components/Groups";
import { MessageHistory } from "@/components/History";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./index.css";

interface ConnectionStatus {
  status: "disconnected" | "connecting" | "connected" | "qr";
  qr?: string;
  message?: string;
}

export function App() {
  const [currentView, setCurrentView] = useState("dashboard");
  const [status, setStatus] = useState<ConnectionStatus>({ status: "disconnected" });

  useEffect(() => {
    // Get initial status
    const fetchStatus = () => {
      fetch("/api/whatsapp/status")
        .then((res) => res.json())
        .then(setStatus)
        .catch(() => {});
    };

    fetchStatus();

    // Set up SSE for real-time updates
    let eventSource: EventSource | null = null;
    let pollInterval: ReturnType<typeof setInterval> | null = null;

    try {
      eventSource = new EventSource("/api/whatsapp/status/stream");
      
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setStatus(data);
        } catch {}
      };

      eventSource.onerror = () => {
        // Fallback to polling if SSE fails
        if (!pollInterval) {
          pollInterval = setInterval(fetchStatus, 1000);
        }
      };
    } catch {
      // Fallback to polling if SSE not supported
      pollInterval = setInterval(fetchStatus, 1000);
    }

    return () => {
      eventSource?.close();
      if (pollInterval) clearInterval(pollInterval);
    };
  }, []);

  const handleConnect = useCallback(async () => {
    try {
      await fetch("/api/whatsapp/connect", { method: "POST" });
    } catch (error) {
      console.error("Failed to connect:", error);
    }
  }, []);

  const handleDisconnect = useCallback(async () => {
    try {
      await fetch("/api/whatsapp/disconnect", { method: "POST" });
    } catch (error) {
      console.error("Failed to disconnect:", error);
    }
  }, []);

  const isConnected = status.status === "connected";

  const renderView = () => {
    switch (currentView) {
      case "contacts":
        return <Contacts isConnected={isConnected} />;
      case "messages":
        return <Messages isConnected={isConnected} />;
      case "templates":
        return <Templates />;
      case "groups":
        return <Groups />;
      case "history":
        return <MessageHistory />;
      case "dashboard":
      default:
        return (
          <Dashboard
            status={status}
            onConnect={handleConnect}
            onDisconnect={handleDisconnect}
            onNavigate={setCurrentView}
          />
        );
    }
  };

  return (
    <ThemeProvider>
      <div className="flex h-screen w-full bg-background overflow-hidden">
        <Sidebar
          currentView={currentView}
          onNavigate={setCurrentView}
          connectionStatus={status.status}
        />
        <main className="flex-1 min-w-0 h-full overflow-y-auto bg-muted/20">
          <div key={currentView} className="h-full px-5 py-5 sm:px-6 sm:py-6 lg:px-10 lg:py-8 animate-fade-up">
            {renderView()}
          </div>
        </main>
        <Toaster />
      </div>
    </ThemeProvider>
  );
}

export default App;
