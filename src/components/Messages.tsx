import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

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

interface MessagesProps {
  isConnected: boolean;
}

export function Messages({ isConnected }: MessagesProps) {
  const [phones, setPhones] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<BulkResult | null>(null);
  const [checkPhone, setCheckPhone] = useState("");
  const [checking, setChecking] = useState(false);
  const [exists, setExists] = useState<boolean | null>(null);

  const handleSend = async () => {
    const phoneList = phones
      .split(/[\n,]/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    if (phoneList.length === 0 || !message.trim()) return;

    setSending(true);
    setResult(null);

    try {
      const res = await fetch("/api/whatsapp/send-bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phones: phoneList, message, delayMs: 1500 }),
      });
      const data = await res.json();
      setResult(data);
    } catch {}

    setSending(false);
  };

  const handleCheck = async () => {
    if (!checkPhone.trim()) return;

    setChecking(true);
    setExists(null);

    try {
      const res = await fetch("/api/whatsapp/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: checkPhone.trim() }),
      });
      const data = await res.json();
      setExists(data.exists);
    } catch {}

    setChecking(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Send Messages</h1>
        <p className="text-muted-foreground">
          Send WhatsApp messages to one or multiple phone numbers
        </p>
      </div>

      {!isConnected && (
        <Card className="border-yellow-500 bg-yellow-50 dark:bg-yellow-950">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                className="h-5 w-5 text-yellow-600"
              >
                <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <p className="text-yellow-800 dark:text-yellow-200">
                Please connect to WhatsApp first to send messages.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Send Messages Card */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                className="h-5 w-5"
              >
                <path d="m22 2-7 20-4-9-9-4Z" />
                <path d="M22 2 11 13" />
              </svg>
              Compose Message
            </CardTitle>
            <CardDescription>
              Enter phone numbers and compose your message below
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phones">Phone Numbers</Label>
                <Textarea
                  id="phones"
                  placeholder="Enter phone numbers (one per line or comma-separated)&#10;&#10;Examples:&#10;+1234567890&#10;0987654321, 1122334455"
                  value={phones}
                  onChange={(e) => setPhones(e.target.value)}
                  disabled={!isConnected || sending}
                  className="min-h-40 font-mono text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  Include country code. Separate multiple numbers with new lines or commas.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  placeholder="Type your message here...&#10;&#10;This message will be sent to all phone numbers listed."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  disabled={!isConnected || sending}
                  className="min-h-40"
                />
                <p className="text-xs text-muted-foreground">
                  {message.length} characters
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-muted-foreground">
                {phones.split(/[\n,]/).filter((p) => p.trim()).length} recipient(s)
              </p>
              <Button
                onClick={handleSend}
                disabled={!isConnected || sending || !phones.trim() || !message.trim()}
                size="lg"
              >
                {sending ? (
                  <>
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Sending...
                  </>
                ) : (
                  <>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      className="h-4 w-4 mr-2"
                    >
                      <path d="m22 2-7 20-4-9-9-4Z" />
                      <path d="M22 2 11 13" />
                    </svg>
                    Send Messages
                  </>
                )}
              </Button>
            </div>

            {/* Results */}
            {result && (
              <Card className="mt-4 bg-muted/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Delivery Results</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div className="text-center p-3 rounded-lg bg-background">
                      <p className="text-2xl font-bold">{result.total}</p>
                      <p className="text-xs text-muted-foreground">Total</p>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-green-100 dark:bg-green-950">
                      <p className="text-2xl font-bold text-green-600">{result.sent}</p>
                      <p className="text-xs text-green-700 dark:text-green-400">Sent</p>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-red-100 dark:bg-red-950">
                      <p className="text-2xl font-bold text-red-600">{result.failed}</p>
                      <p className="text-xs text-red-700 dark:text-red-400">Failed</p>
                    </div>
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-1">
                    {result.results.map((r, i) => (
                      <div
                        key={i}
                        className={`text-sm p-2 rounded flex items-center gap-2 ${
                          r.success ? "bg-green-100 dark:bg-green-950" : "bg-red-100 dark:bg-red-950"
                        }`}
                      >
                        {r.success ? (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            className="h-4 w-4 text-green-600"
                          >
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        ) : (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            className="h-4 w-4 text-red-600"
                          >
                            <circle cx="12" cy="12" r="10" />
                            <path d="m15 9-6 6M9 9l6 6" />
                          </svg>
                        )}
                        <span className="font-mono text-xs">
                          {r.jid.replace("@s.whatsapp.net", "")}
                        </span>
                        {!r.success && (
                          <span className="text-xs text-red-600 ml-auto">{r.error}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>

        {/* Check Number Card */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                className="h-5 w-5"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              Verify Number
            </CardTitle>
            <CardDescription>
              Check if a phone number is registered on WhatsApp
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Input
                placeholder="Enter phone number with country code..."
                value={checkPhone}
                onChange={(e) => setCheckPhone(e.target.value)}
                disabled={!isConnected || checking}
                className="max-w-sm"
              />
              <Button onClick={handleCheck} disabled={!isConnected || checking || !checkPhone.trim()}>
                {checking ? "Checking..." : "Verify"}
              </Button>
            </div>
            {exists !== null && (
              <div
                className={`mt-4 p-4 rounded-lg flex items-center gap-3 ${
                  exists ? "bg-green-100 dark:bg-green-950" : "bg-red-100 dark:bg-red-950"
                }`}
              >
                {exists ? (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    className="h-5 w-5 text-green-600"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    className="h-5 w-5 text-red-600"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="m15 9-6 6M9 9l6 6" />
                  </svg>
                )}
                <span className={exists ? "text-green-700 dark:text-green-300" : "text-red-700 dark:text-red-300"}>
                  {exists
                    ? "This number is registered on WhatsApp"
                    : "This number is not registered on WhatsApp"}
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
