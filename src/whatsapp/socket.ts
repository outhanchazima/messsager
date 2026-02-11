import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  makeCacheableSignalKeyStore,
  fetchLatestBaileysVersion,
  type WASocket,
  type BaileysEventMap,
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

class WhatsAppClient {
  private sock: WASocket | null = null;
  private connectionStatus: ConnectionStatus = { status: "disconnected" };
  private eventListeners: ((status: ConnectionStatus) => void)[] = [];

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

    this.sock.ev.on("creds.update", saveCreds);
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
      return {
        success: false,
        jid: phone,
        error: "Not connected to WhatsApp",
      };
    }

    try {
      const jid = this.formatPhoneNumber(phone);
      const result = await this.sock.sendMessage(jid, { text: message });

      return {
        success: true,
        jid,
        messageId: result?.key?.id ?? undefined,
      };
    } catch (error) {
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
