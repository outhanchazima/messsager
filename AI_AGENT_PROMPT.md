# AI Agent Prompt: WhatsApp Bulk Messaging Application

## Project Overview

Create a **WhatsApp bulk messaging application** as a monorepo with the following tech stack:

- **Frontend**: Angular 21+ (standalone components, signals)
- **Backend**: Bun.js REST API
- **Database**: Supabase PostgreSQL
- **WhatsApp Integration**: Baileys library
- **Styling**: Tailwind CSS 4 with dark/light theme support

---

## Monorepo Structure

```
whatsapp-messenger/
├── package.json                    # Workspace root
├── bun.lockb
├── .env                            # Environment variables
├── .env.example
├── README.md
│
├── apps/
│   ├── api/                        # Bun.js backend
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── src/
│   │   │   ├── index.ts            # Entry point with routes
│   │   │   ├── whatsapp/
│   │   │   │   └── client.ts       # WhatsApp Baileys client
│   │   │   ├── db/
│   │   │   │   ├── supabase.ts     # Supabase client
│   │   │   │   └── schema.ts       # Type definitions
│   │   │   ├── routes/
│   │   │   │   ├── whatsapp.ts     # WhatsApp endpoints
│   │   │   │   ├── contacts.ts     # Contact CRUD
│   │   │   │   ├── templates.ts    # Message templates
│   │   │   │   ├── groups.ts       # Contact groups
│   │   │   │   ├── history.ts      # Message history
│   │   │   │   └── scheduled.ts    # Scheduled messages
│   │   │   └── utils/
│   │   │       └── interpolate.ts  # Template variable interpolation
│   │   └── auth_info_baileys/      # WhatsApp session (gitignored)
│   │
│   └── web/                        # Angular frontend
│       ├── package.json
│       ├── angular.json
│       ├── tsconfig.json
│       ├── tailwind.config.js
│       ├── src/
│       │   ├── main.ts
│       │   ├── index.html
│       │   ├── styles.css          # Tailwind imports
│       │   ├── app/
│       │   │   ├── app.component.ts
│       │   │   ├── app.config.ts
│       │   │   ├── app.routes.ts
│       │   │   ├── core/
│       │   │   │   ├── services/
│       │   │   │   │   ├── api.service.ts
│       │   │   │   │   ├── whatsapp.service.ts
│       │   │   │   │   ├── contacts.service.ts
│       │   │   │   │   ├── templates.service.ts
│       │   │   │   │   ├── groups.service.ts
│       │   │   │   │   └── theme.service.ts
│       │   │   │   └── models/
│       │   │   │       └── types.ts  # Interfaces
│       │   │   ├── shared/
│       │   │   │   └── components/
│       │   │   │       ├── sidebar/
│       │   │   │       ├── toast/
│       │   │   │       └── theme-toggle/
│       │   │   └── features/
│       │   │       ├── dashboard/
│       │   │       ├── contacts/
│       │   │       ├── messages/
│       │   │       ├── templates/
│       │   │       ├── groups/
│       │   │       └── history/
│       │   └── environments/
│
└── packages/                       # Shared packages (optional)
    └── shared/
        └── types.ts                # Shared TypeScript types
```

---

## Database Schema (Supabase PostgreSQL)

Create these tables in Supabase:

```sql
-- Contacts table
CREATE TABLE contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  notify VARCHAR(255),
  img_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Contact groups
CREATE TABLE groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  color VARCHAR(20) DEFAULT '#3b82f6',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Group memberships (many-to-many)
CREATE TABLE group_members (
  group_id UUID REFERENCES groups(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES contacts(id) ON DELETE CASCADE,
  PRIMARY KEY (group_id, contact_id)
);

-- Message templates
CREATE TABLE templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  variables TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Message history
CREATE TABLE message_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone VARCHAR(20) NOT NULL,
  contact_name VARCHAR(255),
  message TEXT NOT NULL,
  status VARCHAR(10) CHECK (status IN ('sent', 'failed')) NOT NULL,
  error TEXT,
  sent_at TIMESTAMPTZ DEFAULT NOW()
);

-- Scheduled messages
CREATE TABLE scheduled_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phones TEXT[] NOT NULL,
  message TEXT NOT NULL,
  scheduled_for TIMESTAMPTZ NOT NULL,
  status VARCHAR(20) CHECK (status IN ('pending', 'sent', 'failed', 'cancelled')) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_message_history_phone ON message_history(phone);
CREATE INDEX idx_message_history_sent_at ON message_history(sent_at DESC);
CREATE INDEX idx_scheduled_messages_status ON scheduled_messages(status, scheduled_for);
```

---

## Backend API Endpoints

### WhatsApp Connection

| Method | Endpoint                      | Description                     |
| ------ | ----------------------------- | ------------------------------- |
| POST   | `/api/whatsapp/connect`       | Initialize WhatsApp connection  |
| POST   | `/api/whatsapp/disconnect`    | Logout from WhatsApp            |
| GET    | `/api/whatsapp/status`        | Get connection status           |
| GET    | `/api/whatsapp/status/stream` | SSE stream for real-time status |

### Messaging

| Method | Endpoint                        | Description                        |
| ------ | ------------------------------- | ---------------------------------- |
| POST   | `/api/whatsapp/send`            | Send single message                |
| POST   | `/api/whatsapp/send-bulk`       | Send bulk text messages            |
| POST   | `/api/whatsapp/send-media`      | Send media (image/video/document)  |
| POST   | `/api/whatsapp/send-bulk-media` | Send bulk with attachments         |
| POST   | `/api/whatsapp/send-template`   | Send using template                |
| POST   | `/api/whatsapp/send-group`      | Send to contact group              |
| POST   | `/api/whatsapp/check`           | Check if number exists on WhatsApp |

### Contacts

| Method | Endpoint               | Description             |
| ------ | ---------------------- | ----------------------- |
| GET    | `/api/contacts`        | List all contacts       |
| POST   | `/api/contacts`        | Add contact             |
| PUT    | `/api/contacts/:id`    | Update contact          |
| DELETE | `/api/contacts/:id`    | Delete contact          |
| POST   | `/api/contacts/import` | Bulk import contacts    |
| GET    | `/api/contacts/export` | Export contacts as JSON |

### Templates

| Method | Endpoint             | Description     |
| ------ | -------------------- | --------------- |
| GET    | `/api/templates`     | List templates  |
| POST   | `/api/templates`     | Create template |
| PUT    | `/api/templates/:id` | Update template |
| DELETE | `/api/templates/:id` | Delete template |

### Groups

| Method | Endpoint                  | Description        |
| ------ | ------------------------- | ------------------ |
| GET    | `/api/groups`             | List groups        |
| POST   | `/api/groups`             | Create group       |
| PUT    | `/api/groups/:id`         | Update group       |
| DELETE | `/api/groups/:id`         | Delete group       |
| POST   | `/api/groups/:id/members` | Add/remove members |

### History & Scheduled

| Method | Endpoint                          | Description              |
| ------ | --------------------------------- | ------------------------ |
| GET    | `/api/history?limit=100&offset=0` | Get message history      |
| DELETE | `/api/history`                    | Clear history            |
| GET    | `/api/scheduled`                  | List scheduled messages  |
| POST   | `/api/scheduled`                  | Schedule a message       |
| DELETE | `/api/scheduled/:id`              | Cancel/delete scheduled  |
| GET    | `/api/stats`                      | Get dashboard statistics |

---

## Key Features to Implement

### 1. WhatsApp Client (Baileys)

```typescript
// Use baileys library for WhatsApp Web connection
// Features:
- QR code generation (convert to data URL for browser display)
- Session persistence in auth_info_baileys folder
- Auto-reconnect on disconnect
- Send text messages
- Send media (image, video, document)
- Check if number exists on WhatsApp
- Rate limiting with configurable delay between messages
```

### 2. Dashboard Component

- Connection status indicator (disconnected/connecting/connected/qr)
- QR code display when status is 'qr'
- Stats cards: Total Contacts, Messages Sent, Failed, Success Rate
- Quick action buttons for navigation
- Real-time updates via SSE

### 3. Messages Component

- Multi-line phone number input (comma or newline separated)
- Rich text message composer with formatting preview
- File attachment support (images, videos, documents)
- Bulk send with progress tracking
- Delivery report showing success/failed per recipient
- Number verification tool

### 4. Contacts Management

- List contacts with search/filter
- Add single contact
- Bulk import from CSV/JSON
- Export contacts
- Delete contacts

### 5. Message Templates

- Create templates with variable placeholders: `{{name}}`, `{{date}}`
- Auto-extract variables from template content
- Preview with sample data
- Use template for bulk sending with per-contact variables

### 6. Contact Groups

- Create groups with custom colors
- Add/remove contacts from groups
- Send messages to entire group

### 7. Message History

- Paginated list of sent messages
- Filter by status (sent/failed)
- Search by phone/message content
- Clear history option

### 8. Scheduled Messages

- Schedule messages for future delivery
- List pending scheduled messages
- Cancel scheduled messages
- Background processor to send at scheduled time

### 9. Theme Support

- Light/dark theme toggle
- Persist preference in localStorage
- System preference detection

---

## Angular-Specific Implementation

### Services (using signals and HttpClient)

```typescript
// Example: whatsapp.service.ts
@Injectable({ providedIn: "root" })
export class WhatsappService {
  private http = inject(HttpClient);

  status = signal<ConnectionStatus>({ status: "disconnected" });

  connect() {
    return this.http.post("/api/whatsapp/connect", {});
  }

  // Use EventSource for SSE
  subscribeToStatus() {
    const eventSource = new EventSource("/api/whatsapp/status/stream");
    eventSource.onmessage = (event) => {
      this.status.set(JSON.parse(event.data));
    };
    return eventSource;
  }
}
```

### Standalone Components

```typescript
// Use standalone components with imports
@Component({
  selector: "app-dashboard",
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `...`,
})
export class DashboardComponent {}
```

### Routing

```typescript
// app.routes.ts
export const routes: Routes = [
  { path: "", redirectTo: "dashboard", pathMatch: "full" },
  {
    path: "dashboard",
    loadComponent: () => import("./features/dashboard/dashboard.component"),
  },
  {
    path: "contacts",
    loadComponent: () => import("./features/contacts/contacts.component"),
  },
  {
    path: "messages",
    loadComponent: () => import("./features/messages/messages.component"),
  },
  {
    path: "templates",
    loadComponent: () => import("./features/templates/templates.component"),
  },
  {
    path: "groups",
    loadComponent: () => import("./features/groups/groups.component"),
  },
  {
    path: "history",
    loadComponent: () => import("./features/history/history.component"),
  },
];
```

---

## Environment Variables

```env
# .env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_KEY=your-service-key
PORT=3000
NODE_ENV=development
```

---

## Package.json Dependencies

### Backend (apps/api/package.json)

```json
{
  "dependencies": {
    "@hapi/boom": "^10.0.1",
    "@supabase/supabase-js": "^2.x",
    "baileys": "^7.0.0-rc.9",
    "pino": "^10.x",
    "qrcode": "^1.5.4"
  },
  "devDependencies": {
    "@types/bun": "latest",
    "@types/qrcode": "^1.5.6"
  }
}
```

### Frontend (apps/web/package.json)

```json
{
  "dependencies": {
    "@angular/core": "latest",
    "@angular/common": "latest",
    "@angular/router": "latest",
    "@angular/forms": "latest",
    "lucide-angular": "latest"
  },
  "devDependencies": {
    "tailwindcss": "latest",
    "@angular/cli": "latest"
  }
}
```

---

## UI Components to Build

1. **Sidebar** - Navigation with active state, connection status indicator
2. **Card** - Reusable card with header, content sections
3. **Button** - Multiple variants (primary, secondary, outline, ghost)
4. **Input** - Text input with label
5. **Textarea** - Multi-line input
6. **Select** - Dropdown select
7. **Toast** - Notification system
8. **Badge** - Status badges
9. **Modal/Dialog** - For confirmations and forms
10. **Table** - For lists with pagination
11. **Loading Spinner** - For async operations

---

## Styling Guidelines

- Use Tailwind CSS utility classes
- Responsive design (mobile-first)
- Consistent spacing scale
- Color scheme:
  - Primary: Blue (#3b82f6)
  - Success: Emerald (#10b981)
  - Error: Red (#ef4444)
  - Warning: Amber (#f59e0b)
- Dark mode support with appropriate contrast
- Smooth transitions and animations

---

## Security Considerations

1. Validate all inputs on backend
2. Sanitize phone numbers (remove non-numeric chars)
3. Rate limit API endpoints
4. Use environment variables for sensitive data
5. Never expose Supabase service key to frontend
6. CORS configuration for production

---

## Development Commands

```bash
# Root workspace
bun install                     # Install all dependencies

# Backend
cd apps/api
bun run dev                     # Start with hot reload
bun run start                   # Production start

# Frontend
cd apps/web
npm run start                   # ng serve with proxy to API
npm run build                   # Production build
```

---

## Proxy Configuration (Angular)

Create `proxy.conf.json` for development:

```json
{
  "/api": {
    "target": "http://localhost:3000",
    "secure": false
  }
}
```

---

## Additional Notes

- The WhatsApp session (`auth_info_baileys/`) should be gitignored
- Implement a background job to process scheduled messages every 30 seconds
- Use Server-Sent Events (SSE) for real-time connection status updates
- Template variables use `{{variableName}}` syntax
- Phone numbers should be stored without country code prefix for flexibility
- Support message formatting: `*bold*`, `_italic_`, `~strikethrough~`
