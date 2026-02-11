import { serve } from "bun";
import index from "./index.html";
import { whatsappClient } from "./whatsapp/socket";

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
  routes: {
    // Serve index.html for all unmatched routes
    "/*": index,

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
        return Response.json({
          success: true,
          stats: {
            ...stats,
            totalContacts: contacts.length,
            connectionStatus: status.status,
          },
        });
      },
    },
  },

  development: process.env.NODE_ENV !== "production" && {
    hmr: true,
    console: true,
  },
});

console.log(`🚀 Server running at ${server.url}`);
