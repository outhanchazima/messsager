import { serve, file } from "bun";
import { whatsappClient } from "./whatsapp/socket";
import { dataStore, interpolateMessage } from "./store/dataStore";
import { join } from "path";
import { existsSync } from "fs";

const isProduction = process.env.NODE_ENV === "production";
const distDir = join(import.meta.dir, "..", "dist");

// Static file serving for production
async function serveStatic(req: Request): Promise<Response> {
  const url = new URL(req.url);
  let pathname = url.pathname;
  
  // Default to index.html for root or non-file paths
  if (pathname === "/" || !pathname.includes(".")) {
    pathname = "/index.html";
  }
  
  const filePath = join(distDir, pathname);
  
  if (existsSync(filePath)) {
    const f = file(filePath);
    return new Response(f);
  }
  
  // Fallback to index.html for SPA routing
  const indexPath = join(distDir, "index.html");
  if (existsSync(indexPath)) {
    return new Response(file(indexPath));
  }
  
  return new Response("Not Found", { status: 404 });
}

// For development, use Bun's HTML import
const devIndex = isProduction ? null : await import("./index.html");

// Store SSE connections for real-time status updates
const sseConnections = new Set<ReadableStreamDefaultController>();
const encoder = new TextEncoder();

// Subscribe to WhatsApp status changes
whatsappClient.onStatusChange((status) => {
  const data = `data: ${JSON.stringify(status)}\n\n`;
  sseConnections.forEach((controller) => {
    try {
      controller.enqueue(encoder.encode(data));
    } catch {
      sseConnections.delete(controller);
    }
  });
});

const server = serve({
  port: Number(process.env.PORT) || 3000,
  routes: {
    // Serve static files - use dist in production, HTML import in dev
    "/*": isProduction ? serveStatic : devIndex!.default,

    // WhatsApp Connection API
    "/api/whatsapp/connect": {
      async POST() {
        try {
          await whatsappClient.connect();
          return Response.json({
            success: true,
            message: "Connection started",
          });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
    },

    "/api/whatsapp/disconnect": {
      async POST() {
        try {
          await whatsappClient.disconnect();
          return Response.json({ success: true, message: "Disconnected" });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
    },

    "/api/whatsapp/status": {
      GET() {
        return Response.json(whatsappClient.getStatus());
      },
    },

    // SSE endpoint for real-time status updates
    "/api/whatsapp/status/stream": {
      GET() {
        const stream = new ReadableStream({
          start(controller) {
            sseConnections.add(controller);
            // Send initial status
            const status = whatsappClient.getStatus();
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify(status)}\n\n`),
            );
          },
          cancel(controller) {
            sseConnections.delete(controller);
          },
        });

        return new Response(stream, {
          headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          },
        });
      },
    },

    // Send single message
    "/api/whatsapp/send": {
      async POST(req) {
        try {
          const body = await req.json();
          const { phone, message } = body;

          if (!phone || !message) {
            return Response.json(
              { success: false, error: "Phone and message are required" },
              { status: 400 },
            );
          }

          const result = await whatsappClient.sendMessage(phone, message);

          // Record in history
          dataStore.addToHistory({
            phone,
            message,
            status: result.success ? "sent" : "failed",
            error: result.error,
          });

          return Response.json(result);
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
    },

    // Send media message (image, video, document)
    "/api/whatsapp/send-media": {
      async POST(req) {
        try {
          const formData = await req.formData();
          const phone = formData.get("phone") as string;
          const caption = formData.get("caption") as string | null;
          const mediaType = formData.get("mediaType") as string;
          const file = formData.get("file") as File | null;

          if (!phone || !file || !mediaType) {
            return Response.json(
              {
                success: false,
                error: "phone, file, and mediaType are required",
              },
              { status: 400 },
            );
          }

          const buffer = Buffer.from(await file.arrayBuffer());
          const result = await whatsappClient.sendMediaMessage(
            phone,
            {
              type: mediaType as "image" | "video" | "document",
              data: buffer,
              mimetype: file.type,
              filename: file.name,
            },
            caption || undefined,
          );

          dataStore.addToHistory({
            phone,
            message: caption || `[${mediaType}: ${file.name}]`,
            status: result.success ? "sent" : "failed",
            error: result.error,
          });

          return Response.json(result);
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
    },

    // Send bulk messages with optional media
    "/api/whatsapp/send-bulk-media": {
      async POST(req) {
        try {
          const formData = await req.formData();
          const phonesRaw = formData.get("phones") as string;
          const message = formData.get("message") as string;
          const delayMs = parseInt(
            (formData.get("delayMs") as string) || "1500",
          );
          const files = formData.getAll("files") as File[];
          const fileTypes = formData.getAll("fileTypes") as string[];

          if (!phonesRaw) {
            return Response.json(
              { success: false, error: "phones are required" },
              { status: 400 },
            );
          }

          const phones: string[] = JSON.parse(phonesRaw);
          if (phones.length === 0) {
            return Response.json(
              { success: false, error: "At least one phone is required" },
              { status: 400 },
            );
          }

          const results = [];
          const contacts = whatsappClient.getContacts();

          for (let i = 0; i < phones.length; i++) {
            const phone = phones[i]!;
            const contact = contacts.find((c) => c.phone === phone);

            // Send text message if provided
            if (message && message.trim()) {
              const textResult = await whatsappClient.sendMessage(
                phone,
                message,
              );
              results.push(textResult);
              dataStore.addToHistory({
                phone,
                contactName: contact?.name,
                message,
                status: textResult.success ? "sent" : "failed",
                error: textResult.error,
              });
            }

            // Send each attached file
            for (let f = 0; f < files.length; f++) {
              const file = files[f];
              if (!file) continue;
              const mediaType = (fileTypes[f] || "document") as
                | "image"
                | "video"
                | "document";
              const buffer = Buffer.from(await file.arrayBuffer());

              const mediaResult = await whatsappClient.sendMediaMessage(
                phone,
                {
                  type: mediaType,
                  data: buffer,
                  mimetype: file.type,
                  filename: file.name,
                },
                undefined,
              );

              if (!message || !message.trim()) {
                results.push(mediaResult);
              }

              dataStore.addToHistory({
                phone,
                contactName: contact?.name,
                message: `[${mediaType}: ${file.name}]`,
                status: mediaResult.success ? "sent" : "failed",
                error: mediaResult.error,
              });
            }

            if (i < phones.length - 1) {
              await new Promise((resolve) => setTimeout(resolve, delayMs));
            }
          }

          const successCount = results.filter((r) => r.success).length;
          return Response.json({
            success: true,
            total: phones.length,
            sent: successCount,
            failed: phones.length - successCount,
            results,
          });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
    },

    // Send bulk messages
    "/api/whatsapp/send-bulk": {
      async POST(req) {
        try {
          const body = await req.json();
          const { phones, message, delayMs = 1000 } = body;

          if (!phones || !Array.isArray(phones) || phones.length === 0) {
            return Response.json(
              { success: false, error: "Phones array is required" },
              { status: 400 },
            );
          }

          if (!message) {
            return Response.json(
              { success: false, error: "Message is required" },
              { status: 400 },
            );
          }

          const results = await whatsappClient.sendBulkMessages(
            phones,
            message,
            delayMs,
          );

          // Record all results in history
          const contacts = whatsappClient.getContacts();
          for (let i = 0; i < results.length; i++) {
            const result = results[i];
            const phone = phones[i];
            if (result && phone) {
              const contact = contacts.find((c) => c.phone === phone);
              dataStore.addToHistory({
                phone,
                contactName: contact?.name,
                message,
                status: result.success ? "sent" : "failed",
                error: result.error,
              });
            }
          }

          const successCount = results.filter((r) => r.success).length;

          return Response.json({
            success: true,
            total: phones.length,
            sent: successCount,
            failed: phones.length - successCount,
            results,
          });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
    },

    // Check if number exists on WhatsApp
    "/api/whatsapp/check": {
      async POST(req) {
        try {
          const body = await req.json();
          const { phone } = body;

          if (!phone) {
            return Response.json(
              { success: false, error: "Phone number is required" },
              { status: 400 },
            );
          }

          const exists = await whatsappClient.checkNumberExists(phone);
          return Response.json({ phone, exists });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
    },

    // Get all contacts
    "/api/whatsapp/contacts": {
      GET() {
        const contacts = whatsappClient.getContacts();
        return Response.json({
          success: true,
          contacts,
          total: contacts.length,
        });
      },
      async POST(req) {
        try {
          const body = await req.json();
          const { phone, name } = body;

          if (!phone) {
            return Response.json(
              { success: false, error: "Phone number is required" },
              { status: 400 },
            );
          }

          const contact = await whatsappClient.addContact(phone, name || phone);
          return Response.json({ success: true, contact });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
      async DELETE(req) {
        try {
          const body = await req.json();
          const { id } = body;

          if (!id) {
            return Response.json(
              { success: false, error: "Contact ID is required" },
              { status: 400 },
            );
          }

          const removed = whatsappClient.removeContact(id);
          return Response.json({ success: removed });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
    },

    // Get message stats
    "/api/whatsapp/stats": {
      GET() {
        const stats = whatsappClient.getStats();
        const status = whatsappClient.getStatus();
        const contacts = whatsappClient.getContacts();
        const historyStats = dataStore.getHistoryStats();
        const templates = dataStore.getTemplates();
        const groups = dataStore.getGroups();
        return Response.json({
          success: true,
          stats: {
            ...stats,
            totalContacts: contacts.length,
            connectionStatus: status.status,
            historyTotal: historyStats.total,
            historySent: historyStats.sent,
            historyFailed: historyStats.failed,
            totalTemplates: templates.length,
            totalGroups: groups.length,
          },
        });
      },
    },

    // Message Templates API
    "/api/templates": {
      GET() {
        const templates = dataStore.getTemplates();
        return Response.json({ success: true, templates });
      },
      async POST(req) {
        try {
          const body = await req.json();
          const { name, content } = body;

          if (!name || !content) {
            return Response.json(
              { success: false, error: "Name and content are required" },
              { status: 400 },
            );
          }

          const template = dataStore.createTemplate(name, content);
          return Response.json({ success: true, template });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
      async PUT(req) {
        try {
          const body = await req.json();
          const { id, name, content } = body;

          if (!id) {
            return Response.json(
              { success: false, error: "Template ID is required" },
              { status: 400 },
            );
          }

          const template = dataStore.updateTemplate(id, { name, content });
          if (!template) {
            return Response.json(
              { success: false, error: "Template not found" },
              { status: 404 },
            );
          }

          return Response.json({ success: true, template });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
      async DELETE(req) {
        try {
          const body = await req.json();
          const { id } = body;

          if (!id) {
            return Response.json(
              { success: false, error: "Template ID is required" },
              { status: 400 },
            );
          }

          const deleted = dataStore.deleteTemplate(id);
          return Response.json({ success: deleted });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
    },

    // Contact Groups API
    "/api/groups": {
      GET() {
        const groups = dataStore.getGroups();
        return Response.json({ success: true, groups });
      },
      async POST(req) {
        try {
          const body = await req.json();
          const { name, color = "#3b82f6", contactIds = [] } = body;

          if (!name) {
            return Response.json(
              { success: false, error: "Group name is required" },
              { status: 400 },
            );
          }

          const group = dataStore.createGroup(name, color, contactIds);
          return Response.json({ success: true, group });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
      async PUT(req) {
        try {
          const body = await req.json();
          const { id, name, color, contactIds } = body;

          if (!id) {
            return Response.json(
              { success: false, error: "Group ID is required" },
              { status: 400 },
            );
          }

          const group = dataStore.updateGroup(id, { name, color, contactIds });
          if (!group) {
            return Response.json(
              { success: false, error: "Group not found" },
              { status: 404 },
            );
          }

          return Response.json({ success: true, group });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
      async DELETE(req) {
        try {
          const body = await req.json();
          const { id } = body;

          if (!id) {
            return Response.json(
              { success: false, error: "Group ID is required" },
              { status: 400 },
            );
          }

          const deleted = dataStore.deleteGroup(id);
          return Response.json({ success: deleted });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
    },

    // Group members management
    "/api/groups/members": {
      async POST(req) {
        try {
          const body = await req.json();
          const { groupId, contactIds, action } = body;

          if (!groupId || !contactIds || !action) {
            return Response.json(
              {
                success: false,
                error: "groupId, contactIds, and action are required",
              },
              { status: 400 },
            );
          }

          let group;
          if (action === "add") {
            group = dataStore.addContactsToGroup(groupId, contactIds);
          } else if (action === "remove") {
            group = dataStore.removeContactsFromGroup(groupId, contactIds);
          } else {
            return Response.json(
              { success: false, error: "Invalid action" },
              { status: 400 },
            );
          }

          if (!group) {
            return Response.json(
              { success: false, error: "Group not found" },
              { status: 404 },
            );
          }

          return Response.json({ success: true, group });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
    },

    // Message History API
    "/api/history": {
      GET(req) {
        const url = new URL(req.url);
        const limit = parseInt(url.searchParams.get("limit") || "100");
        const offset = parseInt(url.searchParams.get("offset") || "0");
        const history = dataStore.getHistory(limit, offset);
        const stats = dataStore.getHistoryStats();
        return Response.json({ success: true, history, stats });
      },
      async DELETE() {
        dataStore.clearHistory();
        return Response.json({ success: true });
      },
    },

    // Send with template
    "/api/whatsapp/send-template": {
      async POST(req) {
        try {
          const body = await req.json();
          const { templateId, phones, variables = {}, delayMs = 1000 } = body;

          if (
            !templateId ||
            !phones ||
            !Array.isArray(phones) ||
            phones.length === 0
          ) {
            return Response.json(
              {
                success: false,
                error: "templateId and phones array are required",
              },
              { status: 400 },
            );
          }

          const template = dataStore.getTemplate(templateId);
          if (!template) {
            return Response.json(
              { success: false, error: "Template not found" },
              { status: 404 },
            );
          }

          const results = [];
          for (let i = 0; i < phones.length; i++) {
            const phone = phones[i];
            // Allow per-contact variables
            const contactVars = variables[phone] || variables;
            const message = interpolateMessage(template.content, contactVars);

            const result = await whatsappClient.sendMessage(phone, message);
            results.push(result);

            // Add to history
            dataStore.addToHistory({
              phone,
              message,
              status: result.success ? "sent" : "failed",
              error: result.error,
            });

            if (i < phones.length - 1) {
              await new Promise((resolve) => setTimeout(resolve, delayMs));
            }
          }

          const successCount = results.filter((r) => r.success).length;
          return Response.json({
            success: true,
            total: phones.length,
            sent: successCount,
            failed: phones.length - successCount,
            results,
          });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
    },

    // Send to group
    "/api/whatsapp/send-group": {
      async POST(req) {
        try {
          const body = await req.json();
          const { groupId, message, delayMs = 1000 } = body;

          if (!groupId || !message) {
            return Response.json(
              { success: false, error: "groupId and message are required" },
              { status: 400 },
            );
          }

          const group = dataStore.getGroup(groupId);
          if (!group) {
            return Response.json(
              { success: false, error: "Group not found" },
              { status: 404 },
            );
          }

          const contacts = whatsappClient.getContacts();
          const phones = group.contactIds
            .map((id) => contacts.find((c) => c.id === id)?.phone)
            .filter(Boolean) as string[];

          if (phones.length === 0) {
            return Response.json(
              { success: false, error: "No valid contacts in group" },
              { status: 400 },
            );
          }

          const results = [];
          for (const phone of phones) {
            const result = await whatsappClient.sendMessage(phone, message);
            results.push(result);

            // Add to history
            const contact = contacts.find((c) => c.phone === phone);
            dataStore.addToHistory({
              phone,
              contactName: contact?.name,
              message,
              status: result.success ? "sent" : "failed",
              error: result.error,
            });

            if (results.length < phones.length) {
              await new Promise((resolve) => setTimeout(resolve, delayMs));
            }
          }

          const successCount = results.filter((r) => r.success).length;
          return Response.json({
            success: true,
            total: phones.length,
            sent: successCount,
            failed: phones.length - successCount,
            results,
          });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
    },

    // Import contacts from CSV
    "/api/contacts/import": {
      async POST(req) {
        try {
          const body = await req.json();
          const { contacts } = body;

          if (!contacts || !Array.isArray(contacts)) {
            return Response.json(
              { success: false, error: "contacts array is required" },
              { status: 400 },
            );
          }

          const imported = [];
          for (const { phone, name } of contacts) {
            if (phone) {
              const contact = await whatsappClient.addContact(
                phone,
                name || phone,
              );
              imported.push(contact);
            }
          }

          return Response.json({
            success: true,
            imported: imported.length,
            contacts: imported,
          });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
    },

    // Export contacts as JSON
    "/api/contacts/export": {
      GET() {
        const contacts = whatsappClient.getContacts();
        return Response.json({ success: true, contacts });
      },
    },

    // Scheduled Messages API
    "/api/scheduled": {
      GET() {
        const scheduled = dataStore.getScheduledMessages();
        return Response.json({ success: true, scheduled });
      },
      async POST(req) {
        try {
          const body = await req.json();
          const { phones, message, scheduledFor } = body;

          if (!phones || !message || !scheduledFor) {
            return Response.json(
              {
                success: false,
                error: "phones, message, and scheduledFor are required",
              },
              { status: 400 },
            );
          }

          const scheduled = dataStore.scheduleMessage(
            phones,
            message,
            scheduledFor,
          );
          return Response.json({ success: true, scheduled });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
      async DELETE(req) {
        try {
          const body = await req.json();
          const { id, cancel } = body;

          if (!id) {
            return Response.json(
              { success: false, error: "Scheduled message ID is required" },
              { status: 400 },
            );
          }

          let success;
          if (cancel) {
            success = dataStore.cancelScheduledMessage(id);
          } else {
            success = dataStore.deleteScheduledMessage(id);
          }

          return Response.json({ success });
        } catch (error) {
          return Response.json(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
          );
        }
      },
    },
  },

  development: process.env.NODE_ENV !== "production" && {
    hmr: true,
    console: true,
  },
});

console.log(`🚀 Server running at ${server.url}`);

// Scheduled message processor - runs every 30 seconds
setInterval(async () => {
  const pendingMessages = dataStore
    .getScheduledMessages()
    .filter(
      (m) =>
        m.status === "pending" &&
        new Date(m.scheduledFor).getTime() <= Date.now(),
    );

  for (const scheduled of pendingMessages) {
    // Mark as processing
    dataStore.updateScheduledMessageStatus(scheduled.id, "sent");

    for (const phone of scheduled.phones) {
      try {
        const result = await whatsappClient.sendMessage(
          phone,
          scheduled.message,
        );
        dataStore.addToHistory({
          phone,
          message: scheduled.message,
          status: result.success ? "sent" : "failed",
          error: result.error,
        });
      } catch (error) {
        dataStore.addToHistory({
          phone,
          message: scheduled.message,
          status: "failed",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    console.log(
      `📅 Processed scheduled message ${scheduled.id} to ${scheduled.phones.length} recipients`,
    );
  }
}, 30000);
