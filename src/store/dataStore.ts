// In-memory data store for app data
// In production, this should be persisted to a database

export interface MessageTemplate {
  id: string;
  name: string;
  content: string;
  variables: string[]; // e.g., ["name", "date"]
  createdAt: string;
  updatedAt: string;
}

export interface ContactGroup {
  id: string;
  name: string;
  color: string;
  contactIds: string[];
  createdAt: string;
}

export interface MessageHistoryItem {
  id: string;
  phone: string;
  contactName?: string;
  message: string;
  status: "sent" | "failed";
  error?: string;
  sentAt: string;
}

export interface ScheduledMessage {
  id: string;
  phones: string[];
  message: string;
  scheduledFor: string;
  status: "pending" | "sent" | "failed" | "cancelled";
  createdAt: string;
}

class DataStore {
  private templates: Map<string, MessageTemplate> = new Map();
  private groups: Map<string, ContactGroup> = new Map();
  private messageHistory: MessageHistoryItem[] = [];
  private scheduledMessages: Map<string, ScheduledMessage> = new Map();

  // Templates
  getTemplates(): MessageTemplate[] {
    return Array.from(this.templates.values()).sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  }

  getTemplate(id: string): MessageTemplate | undefined {
    return this.templates.get(id);
  }

  createTemplate(name: string, content: string): MessageTemplate {
    const id = crypto.randomUUID();
    const variables = this.extractVariables(content);
    const template: MessageTemplate = {
      id,
      name,
      content,
      variables,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.templates.set(id, template);
    return template;
  }

  updateTemplate(
    id: string,
    updates: Partial<Pick<MessageTemplate, "name" | "content">>,
  ): MessageTemplate | null {
    const template = this.templates.get(id);
    if (!template) return null;

    const updated: MessageTemplate = {
      ...template,
      ...updates,
      variables: updates.content
        ? this.extractVariables(updates.content)
        : template.variables,
      updatedAt: new Date().toISOString(),
    };
    this.templates.set(id, updated);
    return updated;
  }

  deleteTemplate(id: string): boolean {
    return this.templates.delete(id);
  }

  private extractVariables(content: string): string[] {
    const matches = content.match(/\{\{(\w+)\}\}/g) || [];
    return [...new Set(matches.map((m) => m.replace(/\{\{|\}\}/g, "")))];
  }

  // Groups
  getGroups(): ContactGroup[] {
    return Array.from(this.groups.values());
  }

  getGroup(id: string): ContactGroup | undefined {
    return this.groups.get(id);
  }

  createGroup(
    name: string,
    color: string,
    contactIds: string[] = [],
  ): ContactGroup {
    const id = crypto.randomUUID();
    const group: ContactGroup = {
      id,
      name,
      color,
      contactIds,
      createdAt: new Date().toISOString(),
    };
    this.groups.set(id, group);
    return group;
  }

  updateGroup(
    id: string,
    updates: Partial<Pick<ContactGroup, "name" | "color" | "contactIds">>,
  ): ContactGroup | null {
    const group = this.groups.get(id);
    if (!group) return null;

    const updated: ContactGroup = { ...group, ...updates };
    this.groups.set(id, updated);
    return updated;
  }

  addContactsToGroup(
    groupId: string,
    contactIds: string[],
  ): ContactGroup | null {
    const group = this.groups.get(groupId);
    if (!group) return null;

    const uniqueIds = [...new Set([...group.contactIds, ...contactIds])];
    group.contactIds = uniqueIds;
    this.groups.set(groupId, group);
    return group;
  }

  removeContactsFromGroup(
    groupId: string,
    contactIds: string[],
  ): ContactGroup | null {
    const group = this.groups.get(groupId);
    if (!group) return null;

    group.contactIds = group.contactIds.filter(
      (id) => !contactIds.includes(id),
    );
    this.groups.set(groupId, group);
    return group;
  }

  deleteGroup(id: string): boolean {
    return this.groups.delete(id);
  }

  // Message History
  addToHistory(
    item: Omit<MessageHistoryItem, "id" | "sentAt">,
  ): MessageHistoryItem {
    const historyItem: MessageHistoryItem = {
      ...item,
      id: crypto.randomUUID(),
      sentAt: new Date().toISOString(),
    };
    this.messageHistory.unshift(historyItem);
    // Keep only last 1000 messages
    if (this.messageHistory.length > 1000) {
      this.messageHistory = this.messageHistory.slice(0, 1000);
    }
    return historyItem;
  }

  getHistory(limit: number = 100, offset: number = 0): MessageHistoryItem[] {
    return this.messageHistory.slice(offset, offset + limit);
  }

  getHistoryStats(): { total: number; sent: number; failed: number } {
    const sent = this.messageHistory.filter((m) => m.status === "sent").length;
    return {
      total: this.messageHistory.length,
      sent,
      failed: this.messageHistory.length - sent,
    };
  }

  clearHistory(): void {
    this.messageHistory = [];
  }

  // Scheduled Messages
  getScheduledMessages(): ScheduledMessage[] {
    return Array.from(this.scheduledMessages.values()).sort(
      (a, b) =>
        new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime(),
    );
  }

  scheduleMessage(
    phones: string[],
    message: string,
    scheduledFor: string,
  ): ScheduledMessage {
    const id = crypto.randomUUID();
    const scheduled: ScheduledMessage = {
      id,
      phones,
      message,
      scheduledFor,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    this.scheduledMessages.set(id, scheduled);
    return scheduled;
  }

  updateScheduledMessageStatus(
    id: string,
    status: ScheduledMessage["status"],
  ): ScheduledMessage | null {
    const scheduled = this.scheduledMessages.get(id);
    if (!scheduled) return null;

    scheduled.status = status;
    this.scheduledMessages.set(id, scheduled);
    return scheduled;
  }

  cancelScheduledMessage(id: string): boolean {
    const scheduled = this.scheduledMessages.get(id);
    if (!scheduled || scheduled.status !== "pending") return false;

    scheduled.status = "cancelled";
    this.scheduledMessages.set(id, scheduled);
    return true;
  }

  deleteScheduledMessage(id: string): boolean {
    return this.scheduledMessages.delete(id);
  }

  getPendingScheduledMessages(): ScheduledMessage[] {
    const now = new Date();
    return Array.from(this.scheduledMessages.values()).filter(
      (m) => m.status === "pending" && new Date(m.scheduledFor) <= now,
    );
  }
}

export const dataStore = new DataStore();

// Utility function to interpolate variables in a message
export function interpolateMessage(
  template: string,
  variables: Record<string, string>,
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return variables[key] ?? match;
  });
}
