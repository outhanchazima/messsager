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
          variant: "destructive",
          title: "Error",
          description: data.error || "Failed to add contact",
        });
      }
    } catch {
       toast({
          variant: "destructive",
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
          variant: "destructive",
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
          variant: "destructive",
          title: "Error",
          description: "Failed to send bulk messages",
        });
    }

    setSending(false);
  };


  const selectedContacts = contacts.filter((c) => selectedIds.has(c.id));

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Contacts
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage your audience and send bulk campaigns
          </p>
        </div>
        <Button onClick={() => setShowAddModal(true)} className="gap-2 shadow-lg shadow-primary/20">
          <UserPlus className="h-4 w-4" />
          Add Contact
        </Button>
      </div>

      {/* Search and Actions Bar */}
      <Card className="border-border/50 bg-card/50 backdrop-blur-sm shadow-sm">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="relative flex-1 w-full sm:max-w-sm">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search contacts by name or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-background/50"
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
                  className="gap-2 animate-in zoom-in-50 flex-1 sm:flex-none"
                >
                  <MessageSquare className="h-4 w-4" />
                  Message Selected ({selectedIds.size})
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contacts List */}
      <Card className="border-border/50 shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                All Contacts ({contacts.length})
              </CardTitle>
              <CardDescription>
                {selectedIds.size > 0
                  ? `${selectedIds.size} contact${selectedIds.size > 1 ? "s" : ""} selected for messaging`
                  : "Select contacts from the list below to start a bulk message"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-4">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              <p>Loading contacts...</p>
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-4 border-2 border-dashed rounded-lg bg-muted/30">
              <Users className="h-12 w-12 opacity-20" />
              <p>
                {contacts.length === 0
                  ? "No contacts yet. Add your first contact to get started!"
                  : "No contacts found matching your search."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredContacts.map((contact) => (
                <div
                  key={contact.id}
                  onClick={() => toggleSelect(contact.id)}
                  className={cn(
                    "group flex items-center gap-3 p-3 rounded-lg border transition-all cursor-pointer relative overflow-hidden",
                    selectedIds.has(contact.id)
                      ? "bg-primary/5 border-primary shadow-[0_0_0_1px] shadow-primary"
                      : "hover:bg-muted/50 hover:border-primary/50"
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

                  <div className="flex items-center justify-center">
                    <Checkbox
                      checked={selectedIds.has(contact.id)}
                      onCheckedChange={() => toggleSelect(contact.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="rounded-full data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                    />
                  </div>
                  
                  <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg transition-colors",
                    selectedIds.has(contact.id)
                      ? "bg-primary text-primary-foreground" 
                      : "bg-muted text-muted-foreground"
                  )}>
                    {contact.name.charAt(0).toUpperCase()}
                  </div>
                  
                  <div className="flex-1 min-w-0 pr-8">
                    <p className="font-medium truncate text-sm">{contact.name}</p>
                    <p className="text-xs text-muted-foreground font-mono truncate">+{contact.phone}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Contact Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <Card className="w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <CardHeader>
              <CardTitle>Add New Contact</CardTitle>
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
                  <span className="absolute left-3 top-2.5 text-muted-foreground text-sm">+</span>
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
              <div className="flex gap-2 justify-end pt-4">
                <Button variant="outline" onClick={() => setShowAddModal(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddContact} disabled={!newContact.phone.trim()}>
                  Add Contact
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Send Message Modal */}
      {showMessageModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <Card className="w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-primary" />
                Draft Bulk Message
              </CardTitle>
              <CardDescription>
                Sending to <span className="font-semibold text-primary">{selectedIds.size}</span> recipients
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 overflow-y-auto flex-1">
              {/* Selected Recipients Preview */}
              <div className="space-y-2">
                <Label>Recipients</Label>
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-3 bg-muted/50 rounded-lg border">
                  {selectedContacts.map((c) => (
                    <span
                      key={c.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-background border shadow-sm rounded-full text-xs font-medium"
                    >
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
                <Label>Message Content</Label>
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
                  <span>{message.length} characters</span>
                </p>
              </div>

              {/* Send Result */}
              {sendResult && (
                <div className="p-4 rounded-lg bg-muted/50 border animate-in slide-in-from-top-2">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-sm">Campaign Results</h4>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-background border">
                      {Math.round((sendResult.sent / sendResult.total) * 100)}% Success Rate
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center mb-4">
                    <div className="bg-background rounded p-2 border">
                      <div className="text-xl font-bold">{sendResult.total}</div>
                      <div className="text-xs text-muted-foreground">Total</div>
                    </div>
                    <div className="bg-background rounded p-2 border border-green-200 text-green-700">
                      <div className="text-xl font-bold">{sendResult.sent}</div>
                      <div className="text-xs opacity-80">Sent</div>
                    </div>
                    <div className="bg-background rounded p-2 border border-red-200 text-red-700">
                      <div className="text-xl font-bold">{sendResult.failed}</div>
                      <div className="text-xs opacity-80">Failed</div>
                    </div>
                  </div>
                  
                  <div className="max-h-32 overflow-y-auto text-xs space-y-1 bg-background p-2 rounded border">
                    {sendResult.results.map((r, i) => (
                      <div
                        key={i}
                        className={`flex items-center justify-between py-1 border-b last:border-0 ${
                          r.success ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        <span className="font-mono">{r.jid.replace("@s.whatsapp.net", "")}</span>
                        <span>{r.success ? "Sent ✓" : "Failed ✗"}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
            
            <div className="p-6 pt-0 flex gap-2 justify-end">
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
                  className="w-32"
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
