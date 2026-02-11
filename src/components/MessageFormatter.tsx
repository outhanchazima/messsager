import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Bold,
  Italic,
  Strikethrough,
  Code,
  List,
  Link,
  ImagePlus,
  Video,
  FileUp,
  X,
  Eye,
  EyeOff,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface MediaAttachment {
  type: "image" | "video" | "document";
  file: File;
  preview?: string;
  caption?: string;
}

interface MessageFormatterProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  attachments: MediaAttachment[];
  onAttachmentsChange: (attachments: MediaAttachment[]) => void;
  placeholder?: string;
}

/** Wraps the selected text or inserts formatting at cursor */
function wrapSelection(
  textarea: HTMLTextAreaElement,
  before: string,
  after: string,
  setValue: (v: string) => void,
) {
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const text = textarea.value;
  const selected = text.slice(start, end);

  const newText = text.slice(0, start) + before + selected + after + text.slice(end);
  setValue(newText);

  // Restore cursor position after React re-render
  requestAnimationFrame(() => {
    textarea.focus();
    if (selected.length > 0) {
      textarea.setSelectionRange(start + before.length, end + before.length);
    } else {
      const cursorPos = start + before.length;
      textarea.setSelectionRange(cursorPos, cursorPos);
    }
  });
}

function insertAtCursor(
  textarea: HTMLTextAreaElement,
  insertion: string,
  setValue: (v: string) => void,
) {
  const start = textarea.selectionStart;
  const text = textarea.value;
  const newText = text.slice(0, start) + insertion + text.slice(start);
  setValue(newText);

  requestAnimationFrame(() => {
    textarea.focus();
    const cursorPos = start + insertion.length;
    textarea.setSelectionRange(cursorPos, cursorPos);
  });
}

/** Convert WhatsApp-formatted text to HTML preview */
function formatPreview(text: string): string {
  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Bold: *text*
  html = html.replace(/\*(.*?)\*/g, "<strong>$1</strong>");
  // Italic: _text_
  html = html.replace(/_(.*?)_/g, "<em>$1</em>");
  // Strikethrough: ~text~
  html = html.replace(/~(.*?)~/g, "<del>$1</del>");
  // Monospace: ```text```
  html = html.replace(/```([\s\S]*?)```/g, "<pre class='inline bg-muted px-1.5 py-0.5 rounded text-xs font-mono'>$1</pre>");
  // Inline code: `text`
  html = html.replace(/`(.*?)`/g, "<code class='bg-muted px-1 py-0.5 rounded text-xs font-mono'>$1</code>");
  // Bullet list lines
  html = html.replace(/^[-•] (.+)$/gm, "<span class='flex gap-1.5'><span>•</span><span>$1</span></span>");
  // Newlines
  html = html.replace(/\n/g, "<br/>");

  return html;
}

const formatActions = [
  { icon: Bold, label: "Bold", before: "*", after: "*", shortcut: "⌘B" },
  { icon: Italic, label: "Italic", before: "_", after: "_", shortcut: "⌘I" },
  { icon: Strikethrough, label: "Strikethrough", before: "~", after: "~", shortcut: "⌘S" },
  { icon: Code, label: "Code", before: "```\n", after: "\n```", shortcut: "⌘E" },
];

export function MessageFormatter({
  value,
  onChange,
  disabled,
  attachments,
  onAttachmentsChange,
  placeholder = "Type your message here...",
}: MessageFormatterProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [showLinkInput, setShowLinkInput] = useState(false);

  const handleFormat = useCallback(
    (before: string, after: string) => {
      if (!textareaRef.current) return;
      wrapSelection(textareaRef.current, before, after, onChange);
    },
    [onChange],
  );

  const handleBulletList = useCallback(() => {
    if (!textareaRef.current) return;
    insertAtCursor(textareaRef.current, "- ", onChange);
  }, [onChange]);

  const handleInsertLink = useCallback(() => {
    if (!textareaRef.current || !linkUrl.trim()) return;
    insertAtCursor(textareaRef.current, linkUrl.trim(), onChange);
    setLinkUrl("");
    setShowLinkInput(false);
  }, [onChange, linkUrl]);

  const handleFileSelect = useCallback(
    (type: "image" | "video" | "document") => (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files) return;

      const newAttachments: MediaAttachment[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file) continue;
        const attachment: MediaAttachment = { type, file };

        if (type === "image" || type === "video") {
          attachment.preview = URL.createObjectURL(file);
        }

        newAttachments.push(attachment);
      }

      onAttachmentsChange([...attachments, ...newAttachments]);
      // Reset the file input
      e.target.value = "";
    },
    [attachments, onAttachmentsChange],
  );

  const removeAttachment = useCallback(
    (index: number) => {
      const updated = [...attachments];
      const removed = updated.splice(index, 1)[0];
      if (removed?.preview) URL.revokeObjectURL(removed.preview);
      onAttachmentsChange(updated);
    },
    [attachments, onAttachmentsChange],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (!e.metaKey && !e.ctrlKey) return;
      const target = e.currentTarget;

      switch (e.key.toLowerCase()) {
        case "b":
          e.preventDefault();
          wrapSelection(target, "*", "*", onChange);
          break;
        case "i":
          e.preventDefault();
          wrapSelection(target, "_", "_", onChange);
          break;
        case "s":
          if (e.shiftKey) {
            e.preventDefault();
            wrapSelection(target, "~", "~", onChange);
          }
          break;
        case "e":
          e.preventDefault();
          wrapSelection(target, "`", "`", onChange);
          break;
      }
    },
    [onChange],
  );

  return (
    <div className="space-y-2">
      {/* Formatting Toolbar */}
      <div className="flex items-center gap-1 flex-wrap">
        {/* Text format buttons */}
        <div className="flex items-center border border-border/50 rounded-xl p-0.5 bg-muted/30">
          {formatActions.map(({ icon: Icon, label, before, after }) => (
            <button
              key={label}
              type="button"
              onClick={() => handleFormat(before, after)}
              disabled={disabled}
              title={label}
              className={cn(
                "h-8 w-8 flex items-center justify-center rounded-md transition-colors",
                "text-muted-foreground hover:text-foreground hover:bg-background",
                "disabled:opacity-40 disabled:cursor-not-allowed",
              )}
            >
              <Icon className="h-4 w-4" />
            </button>
          ))}
          <button
            type="button"
            onClick={handleBulletList}
            disabled={disabled}
            title="Bullet List"
            className={cn(
              "h-8 w-8 flex items-center justify-center rounded-md transition-colors",
              "text-muted-foreground hover:text-foreground hover:bg-background",
              "disabled:opacity-40 disabled:cursor-not-allowed",
            )}
          >
            <List className="h-4 w-4" />
          </button>
        </div>

        {/* Separator */}
        <div className="h-6 w-px bg-border mx-1" />

        {/* Link button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowLinkInput(!showLinkInput)}
            disabled={disabled}
            title="Insert Link"
            className={cn(
              "h-8 w-8 flex items-center justify-center rounded-lg transition-colors",
              showLinkInput
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-muted",
              "disabled:opacity-40 disabled:cursor-not-allowed",
            )}
          >
            <Link className="h-4 w-4" />
          </button>
        </div>

        {/* Separator */}
        <div className="h-6 w-px bg-border mx-1" />

        {/* Media buttons */}
        <div className="flex items-center border border-border/50 rounded-xl p-0.5 bg-muted/30">
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            disabled={disabled}
            title="Attach Image"
            className={cn(
              "h-8 w-8 flex items-center justify-center rounded-md transition-colors",
              "text-muted-foreground hover:text-foreground hover:bg-background",
              "disabled:opacity-40 disabled:cursor-not-allowed",
            )}
          >
            <ImagePlus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => videoInputRef.current?.click()}
            disabled={disabled}
            title="Attach Video"
            className={cn(
              "h-8 w-8 flex items-center justify-center rounded-md transition-colors",
              "text-muted-foreground hover:text-foreground hover:bg-background",
              "disabled:opacity-40 disabled:cursor-not-allowed",
            )}
          >
            <Video className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => docInputRef.current?.click()}
            disabled={disabled}
            title="Attach File"
            className={cn(
              "h-8 w-8 flex items-center justify-center rounded-md transition-colors",
              "text-muted-foreground hover:text-foreground hover:bg-background",
              "disabled:opacity-40 disabled:cursor-not-allowed",
            )}
          >
            <FileUp className="h-4 w-4" />
          </button>
        </div>

        {/* Preview toggle */}
        <div className="ml-auto">
          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            title={showPreview ? "Hide Preview" : "Show Preview"}
            className={cn(
              "h-8 px-2.5 flex items-center gap-1.5 rounded-lg text-xs font-medium transition-colors",
              showPreview
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-muted",
            )}
          >
            {showPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            Preview
          </button>
        </div>
      </div>

      {/* Link URL input */}
      {showLinkInput && (
        <div className="flex items-center gap-2 animate-in slide-in-from-top-2 duration-200">
          <Input
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
            className="h-8 text-sm flex-1"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleInsertLink();
              }
              if (e.key === "Escape") setShowLinkInput(false);
            }}
            autoFocus
          />
          <Button size="sm" onClick={handleInsertLink} className="h-8 text-xs" disabled={!linkUrl.trim()}>
            Insert
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setShowLinkInput(false)} className="h-8 w-8 p-0">
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {/* Editor / Preview */}
      <div className="relative">
        {showPreview ? (
          <div
            className="min-h-30 w-full rounded-md border bg-background px-3 py-2 text-sm prose prose-sm dark:prose-invert max-w-none overflow-auto"
            dangerouslySetInnerHTML={{ __html: formatPreview(value) || '<span class="text-muted-foreground">Nothing to preview</span>' }}
          />
        ) : (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            placeholder={placeholder}
            className={cn(
              "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50",
              "flex field-sizing-content min-h-30 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px]",
              "disabled:cursor-not-allowed disabled:opacity-50 resize-y",
            )}
          />
        )}
      </div>

      {/* Formatting hints */}
      <div className="flex items-center gap-3 text-[11px] text-muted-foreground/50">
        <span><strong>*bold*</strong></span>
        <span><em>_italic_</em></span>
        <span><del>~strike~</del></span>
        <span><code className="text-[10px] bg-muted px-1 py-0.5 rounded">`code`</code></span>
        <span className="ml-auto hidden sm:inline text-[10px]">⌘B / ⌘I / ⌘⇧S / ⌘E</span>
      </div>

      {/* Attachments Preview */}
      {attachments.length > 0 && (
        <div className="space-y-2 animate-in slide-in-from-bottom-3 duration-200">
          <Label className="text-xs text-muted-foreground">
            Attachments ({attachments.length})
          </Label>
          <div className="flex flex-wrap gap-2">
            {attachments.map((att, i) => (
              <div
                key={i}
                className="group relative rounded-lg border bg-muted/50 overflow-hidden"
              >
                {att.type === "image" && att.preview ? (
                  <div className="h-20 w-20">
                    <img
                      src={att.preview}
                      alt={att.file.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : att.type === "video" && att.preview ? (
                  <div className="h-20 w-20 flex items-center justify-center bg-black/80">
                    <Video className="h-6 w-6 text-white" />
                  </div>
                ) : (
                  <div className="h-20 w-20 flex flex-col items-center justify-center p-2">
                    <FileUp className="h-5 w-5 text-muted-foreground mb-1" />
                    <span className="text-[9px] text-muted-foreground text-center truncate w-full">
                      {att.file.name}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => removeAttachment(i)}
                  className="absolute top-1 right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="h-3 w-3" />
                </button>
                <div className="absolute bottom-0 inset-x-0 bg-black/60 px-1.5 py-0.5">
                  <span className="text-[9px] text-white truncate block">
                    {(att.file.size / 1024).toFixed(0)}KB
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Hidden file inputs */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        multiple
        className="hidden"
        onChange={handleFileSelect("image")}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/mp4,video/3gpp,video/quicktime"
        className="hidden"
        onChange={handleFileSelect("video")}
      />
      <input
        ref={docInputRef}
        type="file"
        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip"
        multiple
        className="hidden"
        onChange={handleFileSelect("document")}
      />
    </div>
  );
}
