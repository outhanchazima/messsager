import { useEffect, useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/components/ui/use-toast";
import { MessageFormatter, type MediaAttachment } from "@/components/MessageFormatter";
import { 
  UserPlus, 
  Trash2, 
  Search, 
  MessageSquare, 
  CheckSquare, 
  XSquare,
  Users,
  X,
  Paperclip,
  Send,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Contact {
  id: string;
  name: string;
  phone: string;
  notify?: string;
  imgUrl?: string;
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

interface ContactsProps {
  isConnected: boolean;
}

export function Contacts({ isConnected }: ContactsProps) {
  const { toast } = useToast();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showAddModal, setShowAddModal] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [newContact, setNewContact] = useState({ phone: "", name: "" });
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<MediaAttachment[]>([]);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<BulkResult | null>(null);

  const fetchContacts = async () => {
    try {
      const res = await fetch("/api/whatsapp/contacts");
      const data = await res.json();
      if (data.success) {
        setContacts(data.contacts);
      }
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const filteredContacts = useMemo(() => {
    if (!search.trim()) return contacts;
    const query = search.toLowerCase();
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.phone.includes(query)
    );
  }, [contacts, search]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectAll = () => {
    if (selectedIds.size === filteredContacts.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredContacts.map((c) => c.id)));
    }
  };

  const handleAddContact = async () => {
    if (!newContact.phone.trim()) return;

    try {
      const res = await fetch("/api/whatsapp/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newContact),
      });
      const data = await res.json();
      if (data.success) {
        setContacts((prev) => [...prev, data.contact]);
        setNewContact({ phone: "", name: "" });
        setShowAddModal(false);
        toast({
          title: "Contact Added",
          description: `${data.contact.name} has been added to your contacts.`,
        });
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to add contact",
        });
      }
    } catch {
       toast({
          title: "Error",
          description: "Failed to connect to server",
        });
    }
  };

  const handleDeleteContact = async (id: string, name: string) => {
    if(!confirm(`Delete ${name}?`)) return;
    try {
      const res = await fetch("/api/whatsapp/contacts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (data.success) {
        setContacts((prev) => prev.filter((c) => c.id !== id));
        setSelectedIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        toast({
          title: "Contact Deleted",
          description: "Contact has been removed successfully.",
        });
      }
    } catch {
       toast({
          title: "Error",
          description: "Failed to delete contact",
        });
    }
  };

  const handleSendBulk = async () => {
    if (selectedIds.size === 0 || (!message.trim() && attachments.length === 0)) return;

    setSending(true);
    setSendResult(null);

    const selectedContacts = contacts.filter((c) => selectedIds.has(c.id));
    const phones = selectedContacts.map((c) => c.phone);

    try {
      if (attachments.length > 0) {
        const formData = new FormData();
        formData.append("phones", JSON.stringify(phones));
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
        const result = await res.json();
        setSendResult(result);
        if (result.success) {
          toast({
            title: "Bulk Message Processed",
            description: `Sent: ${result.sent}, Failed: ${result.failed}`,
          });
          setAttachments([]);
        }
      } else {
        const res = await fetch("/api/whatsapp/send-bulk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phones, message, delayMs: 1500 }),
        });
        const result = await res.json();
        setSendResult(result);
        if (result.success) {
          toast({
            title: "Bulk Message Processed",
            description: `Sent: ${result.sent}, Failed: ${result.failed}`,
          });
        }
      }
    } catch {
        toast({
          title: "Error",
          description: "Failed to send bulk messages",
        });
    }

    setSending(false);
  };


  const selectedContacts = contacts.filter((c) => selectedIds.has(c.id));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Contacts
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage your audience and send bulk campaigns
          </p>
        </div>
        <Button onClick={() => setShowAddModal(true)} className="gap-2 shadow-md shadow-primary/20">
          <UserPlus className="h-4 w-4" />
          Add Contact
        </Button>
      </div>

      {/* Search and Actions Bar */}
      <Card className="border-border/50 shadow-sm animate-fade-up stagger-1">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="relative flex-1 w-full sm:max-w-sm">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex gap-2 flex-wrap w-full sm:w-auto">
              <Button variant="outline" size="sm" onClick={selectAll} className="gap-2 flex-1 sm:flex-none">
                {selectedIds.size === filteredContacts.length && filteredContacts.length > 0 ? (
                  <>
                    <XSquare className="h-4 w-4" /> Deselect All
                  </>
                ) : (
                  <>
                    <CheckSquare className="h-4 w-4" /> Select All
                  </>
                )}
              </Button>
              {selectedIds.size > 0 && (
                <Button
                  size="sm"
                  onClick={() => setShowMessageModal(true)}
                  disabled={!isConnected}
                  className="gap-2 animate-scale-in flex-1 sm:flex-none shadow-md shadow-primary/20"
                >
                  <MessageSquare className="h-4 w-4" />
                  Message ({selectedIds.size})
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contacts List */}
      <Card className="border-border/50 shadow-sm animate-fade-up stagger-2">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Users className="h-4 w-4 text-primary" />
                </div>
                All Contacts ({contacts.length})
              </CardTitle>
              <CardDescription className="mt-1">
                {selectedIds.size > 0
                  ? `${selectedIds.size} contact${selectedIds.size > 1 ? "s" : ""} selected`
                  : "Select contacts to start a bulk message"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-4">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
              <p className="text-sm">Loading contacts...</p>
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-4 border-2 border-dashed rounded-xl bg-muted/20">
              <div className="h-16 w-16 rounded-full bg-muted/50 flex items-center justify-center">
                <Users className="h-8 w-8 opacity-30" />
              </div>
              <div className="text-center">
                <p className="font-medium">
                  {contacts.length === 0 ? "No contacts yet" : "No matches found"}
                </p>
                <p className="text-sm mt-1">
                  {contacts.length === 0
                    ? "Add your first contact to get started!"
                    : "Try a different search term."}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredContacts.map((contact) => (
                <div
                  key={contact.id}
                  onClick={() => toggleSelect(contact.id)}
                  className={cn(
                    "group flex items-center gap-3 p-3.5 rounded-xl border transition-all duration-200 cursor-pointer relative overflow-hidden",
                    selectedIds.has(contact.id)
                      ? "bg-primary/5 border-primary/40 shadow-sm shadow-primary/10 ring-1 ring-primary/20"
                      : "hover:bg-accent/50 hover:border-border"
                  )}
                >
                  <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteContact(contact.id, contact.name);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="flex items-center justify-center shrink-0">
                    <Checkbox
                      checked={selectedIds.has(contact.id)}
                      onChange={() => toggleSelect(contact.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="rounded-full data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                    />
                  </div>
                  
                  <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-200 shrink-0",
                    selectedIds.has(contact.id)
                      ? "bg-primary text-primary-foreground shadow-sm" 
                      : "bg-linear-to-br from-muted to-accent text-muted-foreground"
                  )}>
                    {contact.name.charAt(0).toUpperCase()}
                  </div>
                  
                  <div className="flex-1 min-w-0 pr-8">
                    <p className="font-medium truncate text-sm">{contact.name}</p>
                    <p className="text-xs text-muted-foreground font-mono truncate mt-0.5">+{contact.phone}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Contact Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-up" style={{ animationDuration: '200ms' }}>
          <Card className="w-full max-w-md shadow-2xl animate-scale-in border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <UserPlus className="h-4 w-4 text-primary" />
                </div>
                Add New Contact
              </CardTitle>
              <CardDescription>Enter the details for your new contact.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <div className="relative">
                  <Input
                    id="phone"
                    placeholder="e.g., 1234567890"
                    value={newContact.phone}
                    onChange={(e) => setNewContact((p) => ({ ...p, phone: e.target.value }))}
                    className="pl-9"
                  />
                  <span className="absolute left-3 top-2.5 text-muted-foreground text-sm font-mono">+</span>
                </div>
                <p className="text-xs text-muted-foreground">Include country code without special characters.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Name (Optional)</Label>
                <Input
                  id="name"
                  placeholder="John Doe"
                  value={newContact.name}
                  onChange={(e) => setNewContact((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="flex gap-2 justify-end pt-4 border-t">
                <Button variant="outline" onClick={() => setShowAddModal(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddContact} disabled={!newContact.phone.trim()} className="shadow-md shadow-primary/20">
                  Add Contact
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Send Message Modal */}
      {showMessageModal && (
        <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-up" style={{ animationDuration: '200ms' }}>
          <Card className="w-full max-w-lg shadow-2xl animate-scale-in flex flex-col max-h-[90vh] border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <MessageSquare className="h-4 w-4 text-primary" />
                </div>
                Draft Bulk Message
              </CardTitle>
              <CardDescription>
                Sending to <span className="font-semibold text-primary">{selectedIds.size}</span> recipients
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 overflow-y-auto flex-1">
              {/* Selected Recipients Preview */}
              <div className="space-y-2">
                <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Recipients</Label>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-3 bg-muted/30 rounded-xl border">
                  {selectedContacts.map((c) => (
                    <span
                      key={c.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-card border shadow-sm rounded-full text-xs font-medium transition-colors hover:bg-accent"
                    >
                      <span className="h-4 w-4 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[9px] font-bold">
                        {c.name.charAt(0)}
                      </span>
                      {c.name}
                      <button
                        onClick={() => toggleSelect(c.id)}
                        className="hover:bg-muted rounded-full p-0.5 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Message Input */}
              <div className="space-y-2">
                <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Message Content</Label>
                <MessageFormatter
                  value={message}
                  onChange={setMessage}
                  disabled={sending}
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
                  <span>{message.length} chars</span>
                </p>
              </div>

              {/* Send Result */}
              {sendResult && (
                <div className="p-4 rounded-xl bg-muted/30 border animate-fade-up">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-sm">Campaign Results</h4>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-card border font-medium">
                      {Math.round((sendResult.sent / sendResult.total) * 100)}% Success
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center mb-4">
                    <div className="bg-card rounded-xl p-2.5 border">
                      <div className="text-xl font-bold">{sendResult.total}</div>
                      <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Total</div>
                    </div>
                    <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-2.5 border border-emerald-200 dark:border-emerald-800/50">
                      <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{sendResult.sent}</div>
                      <div className="text-[10px] text-emerald-600/70 dark:text-emerald-400/70 uppercase tracking-wider font-medium">Sent</div>
                    </div>
                    <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-2.5 border border-red-200 dark:border-red-800/50">
                      <div className="text-xl font-bold text-red-600 dark:text-red-400">{sendResult.failed}</div>
                      <div className="text-[10px] text-red-600/70 dark:text-red-400/70 uppercase tracking-wider font-medium">Failed</div>
                    </div>
                  </div>
                  
                  <div className="max-h-32 overflow-y-auto text-xs space-y-1 bg-card p-2 rounded-lg border">
                    {sendResult.results.map((r, i) => (
                      <div
                        key={i}
                        className={cn(
                          "flex items-center justify-between py-1.5 px-2 rounded",
                          r.success ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"
                        )}
                      >
                        <span className="font-mono">{r.jid.replace("@s.whatsapp.net", "")}</span>
                        <span className="font-medium">{r.success ? "Sent ✓" : "Failed ✗"}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
            
            <div className="p-6 flex gap-2 justify-end border-t mt-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setShowMessageModal(false);
                  if (sendResult) {
                     setMessage("");
                     setAttachments([]);
                     setSendResult(null);
                  }
                }}
              >
                {sendResult ? "Close" : "Cancel"}
              </Button>
              {!sendResult && (
                <Button
                  onClick={handleSendBulk}
                  disabled={sending || (!message.trim() && attachments.length === 0) || selectedIds.size === 0}
                  className="min-w-30 shadow-md shadow-primary/20"
                >
                  {sending ? (
                    <>
                      <div className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Send Now
                    </>
                  )}
                </Button>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
