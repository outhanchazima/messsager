import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { MessageFormatter, type MediaAttachment } from "@/components/MessageFormatter";
import { 
  Send, 
  Search, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  MessageSquare,
  Paperclip,
} from "lucide-react";
import { cn } from "@/lib/utils";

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
  const { toast } = useToast();
  const [phones, setPhones] = useState("");
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<MediaAttachment[]>([]);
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

    if (phoneList.length === 0 || (!message.trim() && attachments.length === 0)) return;

    setSending(true);
    setResult(null);

    try {
      if (attachments.length > 0) {
        // Use FormData endpoint for media
        const formData = new FormData();
        formData.append("phones", JSON.stringify(phoneList));
        formData.append("message", message);
        formData.append("delayMs", "1500");
        for (const att of attachments) {
          formData.append("files", att.file);
          formData.append("fileTypes", att.type);
        }

        const res = await fetch("/api/whatsapp/send-bulk-media", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        setResult(data);
        if (data.success) {
          toast({
            title: "Bulk Send Complete",
            description: `Sent: ${data.sent}, Failed: ${data.failed}`,
          });
          setAttachments([]);
        }
      } else {
        // Text-only: use JSON endpoint
        const res = await fetch("/api/whatsapp/send-bulk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phones: phoneList, message, delayMs: 1500 }),
        });
        const data = await res.json();
        setResult(data);
        if (data.success) {
          toast({
            title: "Bulk Send Complete",
            description: `Sent: ${data.sent}, Failed: ${data.failed}`,
          });
        }
      }
    } catch {
       toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to send messages",
        });
    }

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
      if (data.exists) {
          toast({
            title: "Number Verified",
            description: "This number is registered on WhatsApp.",
          });
      } else {
          toast({
             variant: "destructive",
             title: "Number Not Found",
             description: "This number is NOT registered on WhatsApp.",
          });
      }
    } catch {
       toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to verify number",
        });
    }

    setChecking(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
          Send Messages
        </h1>
        <p className="text-muted-foreground mt-1">
          Compose and send direct messages to multiple recipients
        </p>
      </div>

      {!isConnected && (
        <Card className="border-yellow-500/50 bg-yellow-500/10 dark:bg-yellow-950/20 shadow-md">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-yellow-600 dark:text-yellow-500">
              <AlertTriangle className="h-5 w-5" />
              <p className="font-medium">
                Please connect to WhatsApp first to send messages.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Send Messages Card */}
        <Card className="lg:col-span-2 border-border/50 bg-card/50 backdrop-blur-sm shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-primary" />
              Compose Message
            </CardTitle>
            <CardDescription>
              Enter phone numbers and your message content below
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phones">Phone Numbers</Label>
                <div className="relative">
                  <Textarea
                    id="phones"
                    placeholder="Enter numbers (custom formatted)...&#10;+1234567890&#10;9876543210"
                    value={phones}
                    onChange={(e) => setPhones(e.target.value)}
                    disabled={!isConnected || sending}
                    className="min-h-[120px] font-mono text-sm pl-10"
                  />
                  <div className="absolute left-3 top-3 text-muted-foreground">
                    <span className="text-xs font-mono">1.</span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground flex justify-between">
                  <span>Separate with new lines or commas</span>
                  <span>{phones.split(/[\n,]/).filter((p) => p.trim()).length} recipient(s)</span>
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">Message Content</Label>
                <MessageFormatter
                  value={message}
                  onChange={setMessage}
                  disabled={!isConnected || sending}
                  attachments={attachments}
                  onAttachmentsChange={setAttachments}
                  placeholder="Type your message here... Use *bold*, _italic_, ~strikethrough~"
                />
                <p className="text-xs text-muted-foreground flex justify-between">
                  <span>
                    {attachments.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-primary">
                        <Paperclip className="h-3 w-3" />
                        {attachments.length} file(s) attached
                      </span>
                    )}
                  </span>
                  <span>{message.length} characters</span>
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                onClick={handleSend}
                disabled={!isConnected || sending || !phones.trim() || (!message.trim() && attachments.length === 0)}
                size="lg"
                className="w-full sm:w-auto shadow-lg shadow-primary/20"
              >
                {sending ? (
                  <>
                    <div className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Send Messages
                  </>
                )}
              </Button>
            </div>

            {/* Results */}
            {result && (
              <div className="space-y-3 animate-in slide-in-from-bottom-5">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-sm">Delivery Report</h4>
                  <span className="text-xs bg-muted px-2 py-1 rounded-full">
                    {new Date().toLocaleTimeString()}
                  </span>
                </div>
                
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-background rounded-lg p-3 border text-center shadow-sm">
                    <p className="text-xl font-bold">{result.total}</p>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Total</p>
                  </div>
                  <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 text-center shadow-sm">
                    <p className="text-xl font-bold text-green-600">{result.sent}</p>
                    <p className="text-xs text-green-600/80 uppercase tracking-wider">Sent</p>
                  </div>
                  <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-center shadow-sm">
                    <p className="text-xl font-bold text-red-600">{result.failed}</p>
                    <p className="text-xs text-red-600/80 uppercase tracking-wider">Failed</p>
                  </div>
                </div>

                <div className="max-h-60 overflow-y-auto space-y-1 rounded-lg border bg-background/50 p-2">
                  {result.results.map((r, i) => (
                    <div
                      key={i}
                      className={cn(
                        "text-sm p-2 rounded flex items-center justify-between border",
                        r.success 
                          ? "bg-green-50/50 border-green-100 text-green-900 dark:bg-green-900/20 dark:text-green-300 dark:border-green-900/50" 
                          : "bg-red-50/50 border-red-100 text-red-900 dark:bg-red-900/20 dark:text-red-300 dark:border-red-900/50"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        {r.success ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                        <span className="font-mono text-xs font-semibold">
                          {r.jid.replace("@s.whatsapp.net", "")}
                        </span>
                      </div>
                      {!r.success && <span className="text-xs opacity-80">{r.error}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Check Number Card */}
        <Card className="lg:col-span-1 border-border/50 bg-card/50 backdrop-blur-sm shadow-sm h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Search className="h-5 w-5 text-primary" />
              Verify Number
            </CardTitle>
            <CardDescription>
              Check registration status
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
               <Label>Phone Number</Label>
               <Input
                placeholder="e.g. 1234567890"
                value={checkPhone}
                onChange={(e) => setCheckPhone(e.target.value)}
                disabled={!isConnected || checking}
              />
            </div>
            
            <Button 
              onClick={handleCheck} 
              disabled={!isConnected || checking || !checkPhone.trim()} 
              variant="outline"
              className="w-full"
            >
              {checking ? (
                 <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              ) : (
                 "Check Status"
              )}
            </Button>

            {exists !== null && (
              <div
                className={cn(
                  "p-4 rounded-lg flex flex-col items-center gap-2 text-center animate-in zoom-in-95",
                  exists 
                    ? "bg-green-100/50 border border-green-200 text-green-800" 
                    : "bg-red-100/50 border border-red-200 text-red-800"
                )}
              >
                {exists ? (
                  <>
                    <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center mb-1">
                      <CheckCircle2 className="h-6 w-6 text-green-600" />
                    </div>
                    <p className="font-semibold text-sm">Valid WhatsApp Number</p>
                  </>
                ) : (
                  <>
                    <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center mb-1">
                      <XCircle className="h-6 w-6 text-red-600" />
                    </div>
                    <p className="font-semibold text-sm">Not Registered</p>
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
