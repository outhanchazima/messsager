import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  makeCacheableSignalKeyStore,
  fetchLatestBaileysVersion,
  type WASocket,
  type BaileysEventMap,
  type Contact,
} from "baileys";
import { Boom } from "@hapi/boom";
import P from "pino";
import QRCode from "qrcode";

const logger = P({ level: "silent" });

export interface ConnectionStatus {
  status: "disconnected" | "connecting" | "connected" | "qr";
  qr?: string;
  message?: string;
}

export interface SendMessageResult {
  success: boolean;
  jid: string;
  messageId?: string;
  error?: string;
}

export interface StoredContact {
  id: string;
  name: string;
  phone: string;
  notify?: string;
  imgUrl?: string;
}

export interface MessageStats {
  totalSent: number;
  totalFailed: number;
  lastSentAt?: string;
}

class WhatsAppClient {
  private sock: WASocket | null = null;
  private connectionStatus: ConnectionStatus = { status: "disconnected" };
  private eventListeners: ((status: ConnectionStatus) => void)[] = [];
  private contacts: Map<string, StoredContact> = new Map();
  private messageStats: MessageStats = { totalSent: 0, totalFailed: 0 };

  async connect(): Promise<void> {
    if (this.sock) {
      return;
    }

    this.updateStatus({
      status: "connecting",
      message: "Initializing connection...",
    });

    const { state, saveCreds } =
      await useMultiFileAuthState("auth_info_baileys");
    const { version } = await fetchLatestBaileysVersion();

    this.sock = makeWASocket({
      version,
      logger,
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, logger),
      },
      printQRInTerminal: true,
      generateHighQualityLinkPreview: true,
    });

    this.sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        // Convert QR string to data URL for rendering in browser
        const qrDataUrl = await QRCode.toDataURL(qr, {
          width: 256,
          margin: 2,
        });
        this.updateStatus({
          status: "qr",
          qr: qrDataUrl,
          message: "Scan QR code with WhatsApp",
        });
      }

      if (connection === "close") {
        const shouldReconnect =
          (lastDisconnect?.error as Boom)?.output?.statusCode !==
          DisconnectReason.loggedOut;

        if (shouldReconnect) {
          this.updateStatus({
            status: "connecting",
            message: "Reconnecting...",
          });
          this.sock = null;
          this.connect();
        } else {
          this.updateStatus({ status: "disconnected", message: "Logged out" });
          this.sock = null;
        }
      } else if (connection === "open") {
        this.updateStatus({
          status: "connected",
          message: "Connected to WhatsApp",
        });
      }
    });

    // Listen for contacts updates
    this.sock.ev.on("contacts.upsert", (contacts) => {
      for (const contact of contacts) {
        this.storeContact(contact);
      }
    });

    this.sock.ev.on("contacts.update", (updates) => {
      for (const update of updates) {
        if (update.id) {
          const existing = this.contacts.get(update.id);
          if (existing) {
            this.contacts.set(update.id, {
              ...existing,
              ...this.formatContact(update as Contact),
            });
          }
        }
      }
    });

    this.sock.ev.on("creds.update", saveCreds);
  }

  private storeContact(contact: Contact): void {
    const stored = this.formatContact(contact);
    if (stored.phone) {
      this.contacts.set(contact.id, stored);
    }
  }

  private formatContact(contact: Contact): StoredContact {
    const phone = contact.id?.replace("@s.whatsapp.net", "") || "";
    return {
      id: contact.id || "",
      name: contact.name || contact.notify || phone,
      phone,
      notify: contact.notify,
      imgUrl: contact.imgUrl ?? undefined,
    };
  }

  getContacts(): StoredContact[] {
    return Array.from(this.contacts.values()).filter(
      (c) => c.phone && !c.id.includes("@g.us"),
    );
  }

  getStats(): MessageStats {
    return this.messageStats;
  }

  async addContact(phone: string, name: string): Promise<StoredContact> {
    const cleaned = phone.replace(/\D/g, "");
    const id = `${cleaned}@s.whatsapp.net`;
    const contact: StoredContact = {
      id,
      name: name || phone,
      phone: cleaned,
    };
    this.contacts.set(id, contact);
    return contact;
  }

  removeContact(id: string): boolean {
    return this.contacts.delete(id);
  }

  async disconnect(): Promise<void> {
    if (this.sock) {
      await this.sock.logout();
      this.sock = null;
      this.updateStatus({ status: "disconnected", message: "Disconnected" });
    }
  }

  private updateStatus(status: ConnectionStatus): void {
    this.connectionStatus = status;
    this.eventListeners.forEach((listener) => listener(status));
  }

  getStatus(): ConnectionStatus {
    return this.connectionStatus;
  }

  onStatusChange(listener: (status: ConnectionStatus) => void): () => void {
    this.eventListeners.push(listener);
    return () => {
      this.eventListeners = this.eventListeners.filter((l) => l !== listener);
    };
  }

  isConnected(): boolean {
    return this.connectionStatus.status === "connected";
  }

  private formatPhoneNumber(phone: string): string {
    // Remove all non-numeric characters
    const cleaned = phone.replace(/\D/g, "");
    // Add WhatsApp suffix
    return `${cleaned}@s.whatsapp.net`;
  }

  async sendMessage(
    phone: string,
    message: string,
  ): Promise<SendMessageResult> {
    if (!this.sock || !this.isConnected()) {
      this.messageStats.totalFailed++;
      return {
        success: false,
        jid: phone,
        error: "Not connected to WhatsApp",
      };
    }

    try {
      const jid = this.formatPhoneNumber(phone);
      const result = await this.sock.sendMessage(jid, { text: message });

      this.messageStats.totalSent++;
      this.messageStats.lastSentAt = new Date().toISOString();

      return {
        success: true,
        jid,
        messageId: result?.key?.id ?? undefined,
      };
    } catch (error) {
      this.messageStats.totalFailed++;
      return {
        success: false,
        jid: phone,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  async sendMediaMessage(
    phone: string,
    media: {
      type: "image" | "video" | "document";
      data: Buffer;
      mimetype: string;
      filename?: string;
    },
    caption?: string,
  ): Promise<SendMessageResult> {
    if (!this.sock || !this.isConnected()) {
      this.messageStats.totalFailed++;
      return { success: false, jid: phone, error: "Not connected to WhatsApp" };
    }

    try {
      const jid = this.formatPhoneNumber(phone);
      let content: Record<string, unknown>;

      if (media.type === "image") {
        content = { image: media.data, mimetype: media.mimetype, caption };
      } else if (media.type === "video") {
        content = { video: media.data, mimetype: media.mimetype, caption };
      } else {
        content = {
          document: media.data,
          mimetype: media.mimetype,
          fileName: media.filename || "file",
          caption,
        };
      }

      const result = await this.sock.sendMessage(jid, content as any);
      this.messageStats.totalSent++;
      this.messageStats.lastSentAt = new Date().toISOString();
      return { success: true, jid, messageId: result?.key?.id ?? undefined };
    } catch (error) {
      this.messageStats.totalFailed++;
      return {
        success: false,
        jid: phone,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  async sendBulkMessages(
    phones: string[],
    message: string,
    delayMs: number = 1000,
  ): Promise<SendMessageResult[]> {
    const results: SendMessageResult[] = [];

    for (const phone of phones) {
      const result = await this.sendMessage(phone, message);
      results.push(result);

      // Add delay between messages to avoid rate limiting
      if (phones.indexOf(phone) < phones.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }

    return results;
  }

  async checkNumberExists(phone: string): Promise<boolean> {
    if (!this.sock || !this.isConnected()) {
      return false;
    }

    try {
      const jid = this.formatPhoneNumber(phone);
      const results = await this.sock.onWhatsApp(jid);
      return results?.[0]?.exists ?? false;
    } catch {
      return false;
    }
  }
}

export const whatsappClient = new WhatsAppClient();
