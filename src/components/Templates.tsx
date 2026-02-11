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
  LayoutTemplate,
  Sparkles,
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
          title: "Error",
          description: data.error || "Failed to save template",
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Message Templates
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Create reusable messages with dynamic variables
          </p>
        </div>
        <Button onClick={openCreate} className="gap-2 shadow-md shadow-primary/20">
          <Plus className="h-4 w-4" /> New Template
        </Button>
      </div>

      {showForm && (
        <Card className="border-border/50 shadow-lg animate-scale-in">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Sparkles className="h-4 w-4 text-primary" />
              </div>
              {editingTemplate ? "Edit Template" : "Create Template"}
            </CardTitle>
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
                 <span className="font-semibold">Tip:</span> Use variables like <code className="bg-muted px-1.5 py-0.5 rounded text-[11px]">{"{{name}}"}</code> or <code className="bg-muted px-1.5 py-0.5 rounded text-[11px]">{"{{date}}"}</code> to personalize.
              </div>
            </div>
            <div className="flex gap-3 justify-end pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  setEditingTemplate(null);
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={saving} className="min-w-25 shadow-md shadow-primary/20">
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
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
          <p className="text-sm">Loading templates...</p>
        </div>
      ) : templates.length === 0 ? (
        <Card className="border-dashed border-2 bg-muted/10 animate-fade-up stagger-1">
          <CardContent className="py-20 flex flex-col items-center text-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <LayoutTemplate className="h-8 w-8 text-primary" />
            </div>
            <div className="max-w-sm">
              <h3 className="text-lg font-semibold mb-1.5">No templates yet</h3>
              <p className="text-sm text-muted-foreground mb-6">
                Templates save you time by letting you reuse common messages. Create your first one to get started.
              </p>
              <Button onClick={openCreate} className="gap-2 shadow-md shadow-primary/20">
                <Plus className="h-4 w-4" /> Create Your First Template
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {templates.map((template, i) => (
            <Card key={template.id} className={cn("group hover-lift flex flex-col border-border/50 h-full animate-fade-up", `stagger-${Math.min(i + 1, 6)}`)}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                      <FileText className="h-4 w-4" />
                    </div>
                    <CardTitle className="text-base line-clamp-1">{template.name}</CardTitle>
                  </div>
                  <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                     <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-primary"
                      onClick={() => copyToClipboard(template.content)}
                      title="Copy content"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      onClick={() => openEdit(template)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleDelete(template.id, template.name)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                <div className="flex-1 bg-muted/20 p-3.5 rounded-xl text-sm text-foreground/80 whitespace-pre-wrap font-mono line-clamp-6 border border-border/50">
                  {template.content}
                </div>
                
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/50">
                  <div className="flex flex-wrap gap-1.5">
                    {template.variables.length > 0 ? (
                      template.variables.slice(0, 3).map((v) => (
                        <span
                          key={v}
                          className="px-2 py-0.5 bg-primary/8 text-primary rounded-full text-[10px] font-semibold border border-primary/15"
                        >
                          {v}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-muted-foreground italic">No variables</span>
                    )}
                    {template.variables.length > 3 && (
                       <span className="text-[10px] text-muted-foreground self-center font-medium">+{template.variables.length - 3}</span>
                    )}
                  </div>
                  <span className="text-[10px] text-muted-foreground font-medium">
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
