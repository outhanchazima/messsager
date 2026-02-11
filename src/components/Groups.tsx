import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Checkbox } from "./ui/checkbox";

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
      }
    } catch (error) {
      console.error("Failed to save group:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this group?")) return;

    try {
      const response = await fetch("/api/groups", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      const data = await response.json();
      if (data.success) fetchData();
    } catch (error) {
      console.error("Failed to delete group:", error);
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Contact Groups</h1>
          <p className="text-gray-500 mt-1">
            Organize contacts into groups for easy bulk messaging
          </p>
        </div>
        <Button onClick={openCreate}>+ New Group</Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingGroup ? "Edit Group" : "Create Group"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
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
              <Label>Color</Label>
              <div className="flex gap-2 mt-2">
                {COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`w-8 h-8 rounded-full border-2 ${
                      formData.color === color ? "border-gray-900" : "border-transparent"
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setFormData({ ...formData, color })}
                  />
                ))}
              </div>
            </div>

            <div>
              <Label>Select Contacts ({selectedContacts.size} selected)</Label>
              <div className="mt-2 max-h-48 overflow-y-auto border rounded-md p-2 space-y-1">
                {contacts.length === 0 ? (
                  <p className="text-sm text-gray-500 py-2 text-center">
                    No contacts available. Add contacts first.
                  </p>
                ) : (
                  contacts.map((contact) => (
                    <label
                      key={contact.id}
                      className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedContacts.has(contact.id)}
                        onChange={() => toggleContact(contact.id)}
                      />
                      <span className="text-sm">
                        {contact.name} ({contact.phone})
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={handleSubmit} disabled={saving}>
                {saving ? "Saving..." : editingGroup ? "Update" : "Create"}
              </Button>
              <Button variant="outline" onClick={closeForm}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="text-center py-8 text-gray-500">Loading groups...</div>
      ) : groups.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="text-4xl mb-4">👥</div>
            <h3 className="font-medium text-gray-900 mb-1">No groups yet</h3>
            <p className="text-gray-500 text-sm mb-4">
              Create groups to organize your contacts
            </p>
            <Button onClick={openCreate}>Create Your First Group</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => {
            const groupContacts = getGroupContacts(group);
            const isExpanded = expandedGroup === group.id;

            return (
              <Card key={group.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: group.color }}
                      />
                      <CardTitle className="text-lg">{group.name}</CardTitle>
                      <span className="text-sm text-gray-500">
                        {groupContacts.length} contacts
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setExpandedGroup(isExpanded ? null : group.id)
                        }
                      >
                        {isExpanded ? "Hide" : "Show"} Members
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(group)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:text-red-700"
                        onClick={() => handleDelete(group.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                {isExpanded && (
                  <CardContent>
                    {groupContacts.length === 0 ? (
                      <p className="text-sm text-gray-500">
                        No contacts in this group
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {groupContacts.map((contact) => (
                          <span
                            key={contact.id}
                            className="px-2 py-1 bg-gray-100 rounded text-sm"
                          >
                            {contact.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
