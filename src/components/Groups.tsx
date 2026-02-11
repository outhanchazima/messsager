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
  Check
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
          variant: "destructive",
          title: "Error",
          description: data.error || "Failed to save group",
        });
      }
    } catch (error) {
       toast({
          variant: "destructive",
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
          variant: "destructive",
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
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Contact Groups
          </h1>
          <p className="text-muted-foreground mt-1">
            Segment your audience for targeted messaging campaigns
          </p>
        </div>
        <Button onClick={openCreate} className="gap-2 shadow-lg shadow-primary/20">
          <Plus className="h-4 w-4" /> New Group
        </Button>
      </div>

      {showForm && (
        <Card className="border-border/50 bg-card/50 backdrop-blur-sm shadow-xl animate-in zoom-in-95 duration-200">
          <CardHeader>
            <CardTitle>{editingGroup ? "Edit Group" : "Create Group"}</CardTitle>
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
                  <div className="flex gap-3 mt-2 flex-wrap">
                    {COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        className={cn(
                          "w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2",
                          formData.color === color ? "border-primary scale-110 shadow-md" : "border-transparent"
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
                  <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                    {selectedContacts.size} selected
                  </span>
                </Label>
                <div className="flex-1 min-h-[200px] max-h-[300px] overflow-y-auto border rounded-xl bg-background/50 p-2 space-y-1">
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
                          "flex items-center gap-3 p-2.5 rounded-lg transition-colors cursor-pointer border border-transparent",
                          selectedContacts.has(contact.id) 
                            ? "bg-primary/10 border-primary/20" 
                            : "hover:bg-muted"
                        )}
                      >
                        <Checkbox
                          checked={selectedContacts.has(contact.id)}
                          onCheckedChange={() => toggleContact(contact.id)}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{contact.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{contact.phone}</p>
                        </div>
                        {selectedContacts.has(contact.id) && (
                          <Check className="h-3 w-3 text-primary" />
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
              <Button onClick={handleSubmit} disabled={saving} className="min-w-[100px]">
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
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p>Loading groups...</p>
        </div>
      ) : groups.length === 0 ? (
        <Card className="border-dashed bg-muted/30">
          <CardContent className="py-16 flex flex-col items-center text-center gap-4">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Users className="h-8 w-8 text-primary" />
            </div>
            <div className="max-w-md">
              <h3 className="text-xl font-semibold mb-2">No groups yet</h3>
              <p className="text-muted-foreground mb-6">
                Create groups to organize your contacts. Groups allow you to send targeted messages to specific segments of your audience.
              </p>
              <Button onClick={openCreate} className="gap-2">
                <Plus className="h-4 w-4" /> Create Your First Group
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => {
            const groupContacts = getGroupContacts(group);
            const isExpanded = expandedGroup === group.id;

            return (
              <Card 
                key={group.id} 
                className="overflow-hidden border-muted transition-all hover:shadow-md group"
              >
                <div 
                  className="h-2 w-full" 
                  style={{ backgroundColor: group.color }}
                />
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg flex items-center gap-2">
                        {group.name}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-2 mt-1">
                         <div className="flex -space-x-2">
                           {groupContacts.slice(0, 3).map((c, i) => (
                             <div 
                               key={i} 
                               className="h-6 w-6 rounded-full bg-muted border-2 border-background flex items-center justify-center text-[10px] font-bold text-muted-foreground overflow-hidden"
                             >
                               {c.name.charAt(0).toUpperCase()}
                             </div>
                           ))}
                           {groupContacts.length > 3 && (
                             <div className="h-6 w-6 rounded-full bg-muted border-2 border-background flex items-center justify-center text-[10px] font-bold text-muted-foreground">
                               +{groupContacts.length - 3}
                             </div>
                           )}
                         </div>
                         <span className="text-xs">
                           {groupContacts.length} member{groupContacts.length !== 1 ? 's' : ''}
                         </span>
                      </CardDescription>
                    </div>
                    <div className="flex gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={() => openEdit(group)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(group.id, group.name)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="pt-0">
                   <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-between mb-2 text-xs text-muted-foreground hover:bg-muted/50 h-8"
                    onClick={() => setExpandedGroup(isExpanded ? null : group.id)}
                  >
                    <span>{isExpanded ? "Hide" : "Show"} Members</span>
                    {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </Button>
                  
                  {isExpanded && (
                    <div className="space-y-2 animate-in slide-in-from-top-2 duration-200">
                      {groupContacts.length === 0 ? (
                        <p className="text-sm text-muted-foreground p-4 text-center border rounded-lg bg-muted/20">
                          No contacts in this group
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-1">
                          {groupContacts.map((contact) => (
                            <span
                              key={contact.id}
                              className="px-2 py-1 bg-secondary text-secondary-foreground rounded-md text-xs font-medium border border-border/50"
                            >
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
