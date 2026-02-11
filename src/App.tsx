import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import "./index.css";

interface ConnectionStatus {
  status: "disconnected" | "connecting" | "connected" | "qr";
  qr?: string;
  message?: string;
}

interface SendResult {
  success: boolean;
  jid: string;
  messageId?: string;
  error?: string;
}

interface BulkResult {
  success: boolean;
  total: number;
  sent: number;
  failed: number;
  results: SendResult[];
}

function ConnectionPanel({
  status,
  onConnect,
  onDisconnect,
}: {
  status: ConnectionStatus;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  const statusColors = {
    disconnected: "bg-gray-500",
    connecting: "bg-yellow-500 animate-pulse",
    connected: "bg-green-500",
    qr: "bg-blue-500",
  };

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          <span className={`w-3 h-3 rounded-full ${statusColors[status.status]}`} />
          WhatsApp Connection
        </CardTitle>
        <CardDescription>{status.message || `Status: ${status.status}`}</CardDescription>
      </CardHeader>
      <CardContent>
        {status.status === "qr" && status.qr && (
          <div className="mb-4 p-4 bg-white rounded-lg inline-block">
            <p className="text-sm text-gray-600 mb-2">Scan this QR code with WhatsApp</p>
            <img src={status.qr} alt="WhatsApp QR Code" className="w-64 h-64" />
          </div>
        )}
        <div className="flex gap-2">
          {status.status === "disconnected" && (
            <Button onClick={onConnect}>Connect to WhatsApp</Button>
          )}
          {status.status === "connected" && (
            <Button variant="destructive" onClick={onDisconnect}>
              Disconnect
            </Button>
          )}
          {status.status === "connecting" && <Button disabled>Connecting...</Button>}
          {status.status === "qr" && <Button disabled>Waiting for scan...</Button>}
        </div>
      </CardContent>
    </Card>
  );
}

function MessagePanel({
  disabled,
  onSend,
}: {
  disabled: boolean;
  onSend: (phones: string[], message: string) => Promise<BulkResult | null>;
}) {
  const [phones, setPhones] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<BulkResult | null>(null);

  const handleSend = async () => {
    const phoneList = phones
      .split(/[\n,]/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    if (phoneList.length === 0 || !message.trim()) {
      return;
    }

    setSending(true);
    setResult(null);

    const res = await onSend(phoneList, message);
    setResult(res);
    setSending(false);
  };

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Send Messages</CardTitle>
        <CardDescription>Send messages to one or multiple phone numbers</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="phones">Phone Numbers</Label>
          <Textarea
            id="phones"
            placeholder="Enter phone numbers (one per line or comma-separated)&#10;e.g., +1234567890, +0987654321"
            value={phones}
            onChange={(e) => setPhones(e.target.value)}
            disabled={disabled || sending}
            className="min-h-[100px]"
          />
        </div>
        <div>
          <Label htmlFor="message">Message</Label>
          <Textarea
            id="message"
            placeholder="Enter your message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={disabled || sending}
            className="min-h-[120px]"
          />
        </div>
        <Button onClick={handleSend} disabled={disabled || sending || !phones.trim() || !message.trim()}>
          {sending ? "Sending..." : "Send Messages"}
        </Button>

        {result && (
          <div className="mt-4 p-4 rounded-lg bg-muted">
            <h4 className="font-semibold mb-2">Results</h4>
            <p className="text-sm">
              Total: {result.total} | Sent: {result.sent} | Failed: {result.failed}
            </p>
            <div className="mt-2 max-h-[200px] overflow-y-auto">
              {result.results.map((r, i) => (
                <div
                  key={i}
                  className={`text-xs p-1 ${r.success ? "text-green-600" : "text-red-600"}`}
                >
                  {r.jid}: {r.success ? "✓ Sent" : `✗ ${r.error}`}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CheckNumberPanel({ disabled }: { disabled: boolean }) {
  const [phone, setPhone] = useState("");
  const [checking, setChecking] = useState(false);
  const [exists, setExists] = useState<boolean | null>(null);

  const handleCheck = async () => {
    if (!phone.trim()) return;

    setChecking(true);
    setExists(null);

    try {
      const res = await fetch("/api/whatsapp/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.trim() }),
      });
      const data = await res.json();
      setExists(data.exists);
    } catch {
      setExists(null);
    }

    setChecking(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Check Number</CardTitle>
        <CardDescription>Verify if a number is registered on WhatsApp</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input
            placeholder="Enter phone number..."
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={disabled || checking}
          />
          <Button onClick={handleCheck} disabled={disabled || checking || !phone.trim()}>
            {checking ? "Checking..." : "Check"}
          </Button>
        </div>
        {exists !== null && (
          <p className={`text-sm ${exists ? "text-green-600" : "text-red-600"}`}>
            {exists ? "✓ Number is on WhatsApp" : "✗ Number not found on WhatsApp"}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function App() {
  const [status, setStatus] = useState<ConnectionStatus>({ status: "disconnected" });

  useEffect(() => {
    // Get initial status
    fetch("/api/whatsapp/status")
      .then((res) => res.json())
      .then(setStatus)
      .catch(() => {});

    // Set up SSE for real-time updates
    const eventSource = new EventSource("/api/whatsapp/status/stream");
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setStatus(data);
      } catch {}
    };

    return () => eventSource.close();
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

  const handleSendBulk = useCallback(async (phones: string[], message: string): Promise<BulkResult | null> => {
    try {
      const res = await fetch("/api/whatsapp/send-bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phones, message, delayMs: 1500 }),
      });
      return await res.json();
    } catch (error) {
      console.error("Failed to send messages:", error);
      return null;
    }
  }, []);

  const isConnected = status.status === "connected";

  return (
    <div className="container mx-auto p-8 max-w-3xl relative z-10">
      <h1 className="text-3xl font-bold mb-8 text-center">WhatsApp Bulk Messenger</h1>

      <ConnectionPanel status={status} onConnect={handleConnect} onDisconnect={handleDisconnect} />

      <MessagePanel disabled={!isConnected} onSend={handleSendBulk} />

      <CheckNumberPanel disabled={!isConnected} />
    </div>
  );
}

export default App;
