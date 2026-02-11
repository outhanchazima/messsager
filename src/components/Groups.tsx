import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Checkbox } from "./ui/checkbox";
import { useToast } from "./ui/use-toast";
import { 
  Users, 
  Plus, 
  Pencil, 
  Trash2, 
  ChevronDown, 
  ChevronUp, 
  Search,
  Check,
  Palette,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ContactGroup {
  id: string;
  name: string;
  color: string;
  contactIds: string[];
  createdAt: string;
}

interface Contact {
  id: string;
  phone: string;
  name: string;
}

const COLORS = [
  "#3b82f6", // blue
  "#10b981", // green
  "#f59e0b", // amber
  "#ef4444", // red
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#06b6d4", // cyan
  "#84cc16", // lime
];

export function Groups() {
  const { toast } = useToast();
  const [groups, setGroups] = useState<ContactGroup[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ContactGroup | null>(null);
  const [formData, setFormData] = useState({ name: "", color: COLORS[0] });
  const [selectedContacts, setSelectedContacts] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const [groupsRes, contactsRes] = await Promise.all([
        fetch("/api/groups"),
        fetch("/api/whatsapp/contacts"),
      ]);

      const [groupsData, contactsData] = await Promise.all([
        groupsRes.json(),
        contactsRes.json(),
      ]);

      if (groupsData.success) setGroups(groupsData.groups);
      if (contactsData.success) setContacts(contactsData.contacts);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async () => {
    if (!formData.name.trim()) return;

    setSaving(true);
    try {
      const method = editingGroup ? "PUT" : "POST";
      const body = editingGroup
        ? { id: editingGroup.id, ...formData, contactIds: Array.from(selectedContacts) }
        : { ...formData, contactIds: Array.from(selectedContacts) };

      const response = await fetch("/api/groups", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();
      if (data.success) {
        fetchData();
        closeForm();
        toast({
          title: editingGroup ? "Group Updated" : "Group Created",
          description: `${formData.name} has been successfully saved.`,
        });
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to save group",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to connect to server",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return;

    try {
      const response = await fetch("/api/groups", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      const data = await response.json();
      if (data.success) {
          fetchData();
          toast({
            title: "Group Deleted",
            description: "The group has been removed.",
          });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete group",
      });
    }
  };

  const openEdit = (group: ContactGroup) => {
    setEditingGroup(group);
    setFormData({ name: group.name, color: group.color });
    setSelectedContacts(new Set(group.contactIds));
    setShowForm(true);
  };

  const openCreate = () => {
    setEditingGroup(null);
    setFormData({ name: "", color: COLORS[0] });
    setSelectedContacts(new Set());
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingGroup(null);
    setFormData({ name: "", color: COLORS[0] });
    setSelectedContacts(new Set());
  };

  const toggleContact = (id: string) => {
    const newSet = new Set(selectedContacts);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedContacts(newSet);
  };

  const getGroupContacts = (group: ContactGroup) => {
    return contacts.filter((c) => group.contactIds.includes(c.id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Contact Groups
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Segment your audience for targeted messaging
          </p>
        </div>
        <Button onClick={openCreate} className="gap-2 shadow-md shadow-primary/20">
          <Plus className="h-4 w-4" /> New Group
        </Button>
      </div>

      {showForm && (
        <Card className="border-border/50 shadow-lg animate-scale-in">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Palette className="h-4 w-4 text-primary" />
              </div>
              {editingGroup ? "Edit Group" : "Create Group"}
            </CardTitle>
            <CardDescription>
              Configure your group settings and add members
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Group Name</Label>
                  <Input
                    id="name"
                    placeholder="e.g., VIP Customers"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div>
                  <Label>Group Color</Label>
                  <div className="flex gap-2.5 mt-2 flex-wrap">
                    {COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        className={cn(
                          "w-9 h-9 rounded-xl border-2 transition-all duration-200 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2",
                          formData.color === color ? "border-foreground scale-110 shadow-lg ring-2 ring-offset-2 ring-foreground/20" : "border-transparent"
                        )}
                        style={{ backgroundColor: color }}
                        onClick={() => setFormData({ ...formData, color })}
                        aria-label={`Select color ${color}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col h-full">
                <Label className="mb-2 flex justify-between items-center">
                  <span>Select Members</span>
                  <span className="text-xs text-primary font-semibold bg-primary/10 px-2.5 py-0.5 rounded-full">
                    {selectedContacts.size} selected
                  </span>
                </Label>
                <div className="flex-1 min-h-50 max-h-75 overflow-y-auto border rounded-xl p-2 space-y-1">
                  {contacts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-sm gap-2">
                      <Users className="h-8 w-8 opacity-20" />
                      <p>No contacts available</p>
                    </div>
                  ) : (
                    contacts.map((contact) => (
                      <label
                        key={contact.id}
                        className={cn(
                          "flex items-center gap-3 p-2.5 rounded-xl transition-all duration-150 cursor-pointer border",
                          selectedContacts.has(contact.id) 
                            ? "bg-primary/8 border-primary/20 ring-1 ring-primary/10" 
                            : "border-transparent hover:bg-muted"
                        )}
                      >
                        <Checkbox
                          checked={selectedContacts.has(contact.id)}
                          onChange={() => toggleContact(contact.id)}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{contact.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{contact.phone}</p>
                        </div>
                        {selectedContacts.has(contact.id) && (
                          <Check className="h-3.5 w-3.5 text-primary" />
                        )}
                      </label>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-3 justify-end pt-4 border-t">
              <Button variant="outline" onClick={closeForm}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={saving} className="min-w-30 shadow-md shadow-primary/20">
                {saving ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                ) : (
                  editingGroup ? "Update Group" : "Create Group"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
          <p className="text-sm">Loading groups...</p>
        </div>
      ) : groups.length === 0 ? (
        <Card className="border-dashed border-2 bg-muted/10 animate-fade-up stagger-1">
          <CardContent className="py-20 flex flex-col items-center text-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Users className="h-8 w-8 text-primary" />
            </div>
            <div className="max-w-sm">
              <h3 className="text-lg font-semibold mb-1.5">No groups yet</h3>
              <p className="text-sm text-muted-foreground mb-6">
                Groups let you send targeted messages to specific segments of your audience.
              </p>
              <Button onClick={openCreate} className="gap-2 shadow-md shadow-primary/20">
                <Plus className="h-4 w-4" /> Create Your First Group
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((group, i) => {
            const groupContacts = getGroupContacts(group);
            const isExpanded = expandedGroup === group.id;

            return (
              <Card 
                key={group.id} 
                className={cn("group hover-lift overflow-hidden border-border/50 transition-all animate-fade-up", `stagger-${Math.min(i + 1, 6)}`)}
              >
                <div 
                  className="h-1.5 w-full" 
                  style={{ backgroundColor: group.color }}
                />
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0">
                      <CardTitle className="text-base flex items-center gap-2">
                        <div 
                           className="h-3 w-3 rounded-full shrink-0"
                           style={{ backgroundColor: group.color }}
                        />
                        <span className="truncate">{group.name}</span>
                      </CardTitle>
                      <CardDescription className="flex items-center gap-2 mt-2">
                         <div className="flex -space-x-1.5">
                           {groupContacts.slice(0, 4).map((c, idx) => (
                             <div 
                               key={idx} 
                               className="h-6 w-6 rounded-full border-2 border-card flex items-center justify-center text-[9px] font-bold text-white overflow-hidden"
                               style={{ backgroundColor: group.color + (idx === 0 ? "" : "cc") }}
                             >
                               {c.name.charAt(0).toUpperCase()}
                             </div>
                           ))}
                           {groupContacts.length > 4 && (
                             <div className="h-6 w-6 rounded-full bg-muted border-2 border-card flex items-center justify-center text-[9px] font-bold text-muted-foreground">
                               +{groupContacts.length - 4}
                             </div>
                           )}
                         </div>
                         <span className="text-xs font-medium">
                           {groupContacts.length} member{groupContacts.length !== 1 ? "s" : ""}
                         </span>
                      </CardDescription>
                    </div>
                    <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={() => openEdit(group)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(group.id, group.name)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="pt-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-between mb-2 text-xs text-muted-foreground hover:bg-muted/50 h-8 rounded-lg"
                    onClick={() => setExpandedGroup(isExpanded ? null : group.id)}
                  >
                    <span>{isExpanded ? "Hide" : "Show"} Members</span>
                    {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </Button>
                  
                  {isExpanded && (
                    <div className="animate-fade-up">
                      {groupContacts.length === 0 ? (
                        <p className="text-sm text-muted-foreground p-4 text-center border rounded-xl bg-muted/10">
                          No contacts in this group
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-1">
                          {groupContacts.map((contact) => (
                            <span
                              key={contact.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-muted/50 text-foreground/80 rounded-lg text-xs font-medium border border-border/50"
                            >
                              <span 
                                className="h-4 w-4 rounded-full text-[8px] font-bold text-white flex items-center justify-center shrink-0"
                                style={{ backgroundColor: group.color }}
                              >
                                {contact.name.charAt(0).toUpperCase()}
                              </span>
                              {contact.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
