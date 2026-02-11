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
  ShieldCheck,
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
             title: "Number Not Found",
             description: "This number is NOT registered on WhatsApp.",
          });
      }
    } catch {
       toast({
          title: "Error",
          description: "Failed to verify number",
        });
    }

    setChecking(false);
  };

  const recipientCount = phones.split(/[\n,]/).filter((p) => p.trim()).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="animate-fade-up">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Send Messages
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Compose and send messages to multiple recipients
        </p>
      </div>

      {!isConnected && (
        <Card className="border-amber-300/50 dark:border-amber-600/30 bg-amber-50/80 dark:bg-amber-950/30 shadow-sm animate-fade-up">
          <CardContent className="py-4">
            <div className="flex items-center gap-3 text-amber-700 dark:text-amber-400">
              <div className="h-9 w-9 rounded-lg bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <p className="font-medium text-sm">WhatsApp Not Connected</p>
                <p className="text-xs opacity-80 mt-0.5">Connect to WhatsApp first to send messages.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Send Messages Card */}
        <Card className="lg:col-span-2 border-border/50 shadow-sm animate-fade-up stagger-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <MessageSquare className="h-4 w-4 text-primary" />
              </div>
              Compose Message
            </CardTitle>
            <CardDescription>
              Enter phone numbers and your message content below
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="phones">Phone Numbers</Label>
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {recipientCount} recipient{recipientCount !== 1 ? "s" : ""}
                  </span>
                </div>
                <Textarea
                  id="phones"
                  placeholder="Enter numbers, one per line or comma-separated...&#10;+1234567890&#10;9876543210"
                  value={phones}
                  onChange={(e) => setPhones(e.target.value)}
                  disabled={!isConnected || sending}
                  className="min-h-30 font-mono text-sm resize-y"
                />
                <p className="text-xs text-muted-foreground">
                  Separate with new lines or commas. Include country code.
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
                className="w-full sm:w-auto shadow-md shadow-primary/20 min-w-40"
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
              <div className="space-y-3 animate-fade-up">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-sm">Delivery Report</h4>
                  <span className="text-xs bg-muted px-2.5 py-1 rounded-full font-medium">
                    {new Date().toLocaleTimeString()}
                  </span>
                </div>
                
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-card rounded-xl p-3 border text-center">
                    <p className="text-xl font-bold">{result.total}</p>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium mt-1">Total</p>
                  </div>
                  <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/40 rounded-xl p-3 text-center">
                    <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{result.sent}</p>
                    <p className="text-[10px] text-emerald-600/70 dark:text-emerald-400/70 uppercase tracking-wider font-medium mt-1">Sent</p>
                  </div>
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40 rounded-xl p-3 text-center">
                    <p className="text-xl font-bold text-red-600 dark:text-red-400">{result.failed}</p>
                    <p className="text-[10px] text-red-600/70 dark:text-red-400/70 uppercase tracking-wider font-medium mt-1">Failed</p>
                  </div>
                </div>

                <div className="max-h-60 overflow-y-auto space-y-1.5 rounded-xl border bg-card p-2">
                  {result.results.map((r, i) => (
                    <div
                      key={i}
                      className={cn(
                        "text-sm p-2.5 rounded-lg flex items-center justify-between",
                        r.success 
                          ? "bg-emerald-50/80 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-300" 
                          : "bg-red-50/80 dark:bg-red-900/20 text-red-800 dark:text-red-300"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        {r.success ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />
                        )}
                        <span className="font-mono text-xs font-medium">
                          {r.jid.replace("@s.whatsapp.net", "")}
                        </span>
                      </div>
                      {!r.success && <span className="text-xs opacity-80 ml-2 truncate">{r.error}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Check Number Card */}
        <Card className="lg:col-span-1 border-border/50 shadow-sm h-fit animate-fade-up stagger-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
              Verify Number
            </CardTitle>
            <CardDescription>
              Check if a number is on WhatsApp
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
                  "p-5 rounded-xl flex flex-col items-center gap-2.5 text-center animate-scale-in",
                  exists 
                    ? "bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/40" 
                    : "bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40"
                )}
              >
                {exists ? (
                  <>
                    <div className="h-12 w-12 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                      <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-emerald-800 dark:text-emerald-300">Valid WhatsApp Number</p>
                      <p className="text-xs text-emerald-600/70 dark:text-emerald-400/60 mt-0.5">This number is registered</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="h-12 w-12 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center">
                      <XCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-red-800 dark:text-red-300">Not Registered</p>
                      <p className="text-xs text-red-600/70 dark:text-red-400/60 mt-0.5">Number not found on WhatsApp</p>
                    </div>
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
