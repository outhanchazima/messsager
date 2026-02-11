import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { useToast } from "./ui/use-toast";
import { MessageFormatter, type MediaAttachment } from "@/components/MessageFormatter";
import { 
  FileText, 
  Plus, 
  Pencil, 
  Trash2, 
  Copy, 
  LayoutTemplate
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MessageTemplate {
  id: string;
  name: string;
  content: string;
  variables: string[];
  createdAt: string;
  updatedAt: string;
}

export function Templates() {
  const { toast } = useToast();
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTemplate, setEditingTemplate] = useState<MessageTemplate | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: "", content: "" });
  const [saving, setSaving] = useState(false);

  const fetchTemplates = async () => {
    try {
      const response = await fetch("/api/templates");
      const data = await response.json();
      if (data.success) {
        setTemplates(data.templates);
      }
    } catch (error) {
      console.error("Failed to fetch templates:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleSubmit = async () => {
    if (!formData.name.trim() || !formData.content.trim()) return;

    setSaving(true);
    try {
      const method = editingTemplate ? "PUT" : "POST";
      const body = editingTemplate
        ? { id: editingTemplate.id, ...formData }
        : formData;

      const response = await fetch("/api/templates", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();
      if (data.success) {
        fetchTemplates();
        setShowForm(false);
        setEditingTemplate(null);
        setFormData({ name: "", content: "" });
        toast({
          title: editingTemplate ? "Template Updated" : "Template Created",
          description: "Your message template has been saved successfully.",
        });
      } else {
         toast({
          variant: "destructive",
          title: "Error",
          description: data.error || "Failed to save template",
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
    if (!confirm(`Delete template "${name}"?`)) return;

    try {
      const response = await fetch("/api/templates", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      const data = await response.json();
      if (data.success) {
        fetchTemplates();
        toast({
          title: "Template Deleted",
          description: "The template has been removed.",
        });
      }
    } catch (error) {
       toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to delete template",
        });
    }
  };

  const openEdit = (template: MessageTemplate) => {
    setEditingTemplate(template);
    setFormData({ name: template.name, content: template.content });
    setShowForm(true);
  };

  const openCreate = () => {
    setEditingTemplate(null);
    setFormData({ name: "", content: "" });
    setShowForm(true);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied",
      description: "Template content copied to clipboard",
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Message Templates
          </h1>
          <p className="text-muted-foreground mt-1">
            Create reusable messages with dynamic variables for personalization
          </p>
        </div>
        <Button onClick={openCreate} className="gap-2 shadow-lg shadow-primary/20">
          <Plus className="h-4 w-4" /> New Template
        </Button>
      </div>

      {showForm && (
        <Card className="border-border/50 bg-card/50 backdrop-blur-sm shadow-xl animate-in zoom-in-95 duration-200">
          <CardHeader>
            <CardTitle>{editingTemplate ? "Edit Template" : "Create Template"}</CardTitle>
            <CardDescription>
              Define your message content and available variables
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="name">Template Name</Label>
              <Input
                id="name"
                placeholder="e.g., Welcome Message"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="bg-background/50"
              />
            </div>
            <div>
              <Label htmlFor="content">Message Content</Label>
              <MessageFormatter
                value={formData.content}
                onChange={(content) => setFormData({ ...formData, content })}
                disabled={saving}
                attachments={[]}
                onAttachmentsChange={() => {}}
                placeholder="Hello {{name}}! Thank you for joining us... Use *bold*, _italic_, ~strikethrough~"
              />
              <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                 <span className="font-semibold">Tip:</span> Use variables like <code className="bg-muted px-1 rounded">{"{{name}}"}</code> or <code className="bg-muted px-1 rounded">{"{{date}}"}</code> to personalize your messages.
              </div>
            </div>
            <div className="flex gap-3 justify-end pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  setEditingTemplate(null);
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={saving} className="min-w-[100px]">
                {saving ? (
                   <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                ) : (
                   editingTemplate ? "Update" : "Create"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p>Loading templates...</p>
        </div>
      ) : templates.length === 0 ? (
        <Card className="border-dashed bg-muted/30">
          <CardContent className="py-16 flex flex-col items-center text-center gap-4">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              <LayoutTemplate className="h-8 w-8 text-primary" />
            </div>
            <div className="max-w-md">
              <h3 className="text-xl font-semibold mb-2">No templates yet</h3>
              <p className="text-muted-foreground mb-6">
                Templates save you time by letting you reuse common messages. create your first one to get started.
              </p>
              <Button onClick={openCreate} className="gap-2">
                <Plus className="h-4 w-4" /> Create Your First Template
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {templates.map((template) => (
            <Card key={template.id} className="group hover:shadow-md transition-all flex flex-col border-muted h-full">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center text-primary">
                      <FileText className="h-4 w-4" />
                    </div>
                    <CardTitle className="text-lg line-clamp-1">{template.name}</CardTitle>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                     <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground"
                      onClick={() => copyToClipboard(template.content)}
                      title="Copy content"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      onClick={() => openEdit(template)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleDelete(template.id, template.name)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                <div className="flex-1 bg-muted/30 p-3 rounded-md mb-3 text-sm text-foreground/80 whitespace-pre-wrap font-mono line-clamp-6 border">
                  {template.content}
                </div>
                
                <div className="flex items-center justify-between mt-auto pt-2 border-t border-border/50">
                  <div className="flex flex-wrap gap-1.5">
                    {template.variables.length > 0 ? (
                      template.variables.slice(0, 3).map((v) => (
                        <span
                          key={v}
                          className="px-1.5 py-0.5 bg-primary/10 text-primary rounded text-[10px] font-medium border border-primary/20"
                        >
                          {v}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground italic">No variables</span>
                    )}
                    {template.variables.length > 3 && (
                       <span className="text-[10px] text-muted-foreground self-center">+{template.variables.length - 3}</span>
                    )}
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(template.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
