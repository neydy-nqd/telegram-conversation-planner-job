# 🤖 Telegram Conversation Planner - Job Scheduler

Automated multi-account Telegram conversation orchestration tool. Sends messages in a natural tree-based conversation flow using multiple Telegram accounts.

## 🎯 Features

- ✅ **Multi-account orchestration** - Different accounts send different messages
- ✅ **Tree-based conversation flow** - Parent-child reply structure
- ✅ **Natural timing** - Random delays (30-60s) between messages
- ✅ **Priority ordering** - Messages sent based on `order` field
- ✅ **Auto-retry** - 3 attempts with exponential backoff
- ✅ **Cron scheduling** - Automatically checks for new scenarios every 5 minutes
- ✅ **Topic/Thread support** - Send to specific Telegram topics
- ✅ **Image support** - Send photos with messages
- ✅ **Status tracking** - `approved` → `sent` → `failed`

## 📊 Database Schema

### Tables
- `scenarios` - Conversation scenarios
- `members` - Telegram accounts (with scapper API URLs)
- `comment_nodes` - Messages in tree structure

### Flow
```
comment_nodes (parent_id IS NULL) 
  → Root messages
    → Children (parent_id = root.id)
      → Grandchildren (parent_id = child.id)
        → ... (recursive)
```

## 🚀 Installation

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
Create `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

Edit `.env` with your database credentials:
```env
DATABASE_URL=postgresql://user:password@host:port/database
ENABLE_CRON=true
TELEGRAM_DELAY_MIN=30000
TELEGRAM_DELAY_MAX=60000
```

### 3. Run the application

**Development mode:**
```bash
npm run start:dev
```

**Production mode:**
```bash
npm run build
npm run start:prod
```

## ⚙️ Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `NODE_ENV` | Environment (development/production) | development |
| `PORT` | Application port | 3000 |
| `ENABLE_CRON` | Enable/disable cron job | true |
| `TELEGRAM_DELAY_MIN` | Min delay between messages (ms) | 30000 |
| `TELEGRAM_DELAY_MAX` | Max delay between messages (ms) | 60000 |
| `TELEGRAM_RETRY_ATTEMPTS` | Number of retry attempts | 3 |
| `TELEGRAM_RETRY_DELAY` | Delay between retries (ms) | 5000 |

## 📝 Usage

### 1. Set up Members
Add members to the `members` table with their scapper API URLs:

```sql
INSERT INTO members (id, name, handle, scapper_url, role)
VALUES (
  'member_001',
  'Nick A',
  '@nicka',
  'https://your-scapper-api.com/api',
  'editor'
);
```

### 2. Create Scenario
```sql
INSERT INTO scenarios (id, title, target_telegram_id, target_topic_id)
VALUES (
  'scenario_001',
  'Marketing Campaign',
  '-1001234567890',
  '123'
);
```

### 3. Add Comment Nodes
```sql
-- Root message
INSERT INTO comment_nodes (
  id, scenario_id, parent_id, depth, "order", 
  author_id, text, status
) VALUES (
  'node_001', 'scenario_001', NULL, 1, 0,
  'member_001', 'Hello everyone!', 'approved'
);

-- Reply to root
INSERT INTO comment_nodes (
  id, scenario_id, parent_id, depth, "order",
  author_id, text, status
) VALUES (
  'node_002', 'scenario_001', 'node_001', 2, 1,
  'member_002', 'Hi! How are you?', 'approved'
);
```

### 4. Let it run!
The cron job will automatically:
1. ✅ Check for scenarios every 5 minutes
2. ✅ Find approved nodes (status = `approved`)
3. ✅ Send messages in order (by `order` field)
4. ✅ Update status to `sent`
5. ✅ Handle replies with proper threading

## 🔧 Manual Trigger

To manually trigger the job (for testing):

```typescript
// In your code or controller
import { ScenarioSenderCron } from './modules/scenario-sender/scenario-sender.cron';

@Controller('api/trigger')
export class TriggerController {
  constructor(private readonly cron: ScenarioSenderCron) {}

  @Post()
  async trigger() {
    await this.cron.manualTrigger();
    return { message: 'Triggered successfully' };
  }
}
```

## 📚 Architecture

```
src/
├── entities/              # TypeORM entities (map to existing DB)
│   ├── scenario.entity.ts
│   ├── member.entity.ts
│   └── comment-node.entity.ts
├── modules/
│   ├── telegram/          # Telegram API wrapper
│   │   ├── telegram.service.ts
│   │   └── interfaces/
│   └── scenario-sender/   # Core logic
│       ├── scenario-sender.service.ts  # Tree traversal & sending
│       ├── scenario-sender.cron.ts     # Cron job (every 5 min)
│       └── scenario-sender.module.ts
├── config/               # Database config
└── utils/               # Utility functions (delay)
```

## 🐛 Troubleshooting

### Cron not running
- Check `ENABLE_CRON=true` in `.env`
- Check logs for errors
- Verify database connection

### Messages not sending
- Check member's `scapper_url` is valid
- Check member exists in database
- Check API endpoint is accessible
- Review logs for detailed error messages

### Database connection failed
- Verify `DATABASE_URL` in `.env`
- Check database is accessible
- For Railway: SSL is enabled by default

## 📊 Logs

Application logs include:
- 🚀 Scenario processing start/end
- 📨 Each message send attempt
- ✅ Successful sends with message IDs
- ❌ Failed sends with error details
- ⏱️ Random delays between messages
- 🌳 Tree traversal progress

## 🔒 Security Notes

- ⚠️ `.env` file contains sensitive credentials - **DO NOT** commit to Git
- ⚠️ Scapper API URLs may contain authentication tokens
- ⚠️ Consider using environment variables in production

## 📄 License

MIT

---

**Made with ❤️ for automated Telegram conversations**


