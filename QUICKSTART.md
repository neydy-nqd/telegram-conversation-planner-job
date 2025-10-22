# 🚀 Quick Start Guide

## Bước 1: Cài Đặt Dependencies

```bash
npm install
```

## Bước 2: Cấu Hình Database

File `.env` đã được tạo sẵn với connection string Railway:
```env
DATABASE_URL=postgresql://postgres:kHaTiXAbaFXZHMBExvOljJeqiiDhYnQY@switchback.proxy.rlwy.net:57141/railway
```

## Bước 3: Chuẩn Bị Data

### ✅ Đã có trong DB:
- ✅ 1 scenario: "test" (ID: `qadqso795mh1mht73`)
- ✅ 1 member: "test" (@test)
- ✅ 3 comment nodes

### ⚠️ Cần cập nhật:
Member hiện tại có `scapper_url = ""` (rỗng). Cần cập nhật:

```sql
UPDATE members 
SET scapper_url = 'https://dyngyn-production.up.railway.app/api'
WHERE id = 'mnxnbd0y7mh1mhpee';
```

**Hoặc sử dụng script SQL:**

```bash
node -e "
const { Client } = require('pg');
const client = new Client({ 
  connectionString: 'postgresql://postgres:kHaTiXAbaFXZHMBExvOljJeqiiDhYnQY@switchback.proxy.rlwy.net:57141/railway' 
});
client.connect().then(() => {
  return client.query(
    \"UPDATE members SET scapper_url = 'https://dyngyn-production.up.railway.app/api' WHERE id = 'mnxnbd0y7mh1mhpee'\"
  );
}).then(() => {
  console.log('✅ Updated member scapper_url');
  client.end();
});
"
```

## Bước 4: Chạy Ứng Dụng

### Development mode (với hot reload):
```bash
npm run start:dev
```

### Production mode:
```bash
npm run build
npm run start:prod
```

## Bước 5: Kiểm Tra

### 🔍 Check logs:
Sau khi chạy, bạn sẽ thấy:
```
⏰ Cron triggered at: [timestamp]
🚀 Starting scenario processing...
📋 Found 1 scenario(s)
📝 Processing Scenario: test
🌳 Found 1 root node(s) to process
```

### 🧪 Test với data hiện tại:

**Cấu trúc hiện có:**
```
Root (ID: ee8j5wg9rmh1mhw59) - Status: approved ✅
├─ Child 1 (ID: lfwivm7ybmh1mzciu) - Status: draft ❌
└─ Child 2 (ID: uc11ygfkcmh1mzfvg) - Status: draft ❌
```

**Chỉ Root sẽ được gửi** vì:
- ✅ Root: `status = 'approved'` → SẼ GỬI
- ❌ Children: `status = 'draft'` → KHÔNG GỬI

### 🔧 Để test full flow, cập nhật status:

```sql
-- Approve tất cả nodes
UPDATE comment_nodes 
SET status = 'approved' 
WHERE status = 'draft';
```

## Bước 6: Theo Dõi Flow

### Timeline dự kiến:
```
00:00 - App khởi động
05:00 - Cron chạy lần 1
05:01 - Gửi root node → Lưu message_id
05:45 - Random delay ~44s
05:45 - Gửi child 1 (reply vào root)
06:18 - Random delay ~33s
06:18 - Gửi child 2 (reply vào root)
10:00 - Cron chạy lần 2 (không có node mới)
```

### Log sẽ hiển thị:
- ✅ Mỗi message gửi thành công
- ✅ Message IDs từ Telegram
- ✅ Random delays
- ✅ Reply threading
- ✅ Status updates

## 🎯 Testing Manual Trigger

Nếu muốn test ngay không đợi 5 phút:

### Option 1: Tắt delay (testing)
Sửa `.env`:
```env
TELEGRAM_DELAY_MIN=1000   # 1 giây
TELEGRAM_DELAY_MAX=2000   # 2 giây
```

### Option 2: Chạy ngay lập tức
Thêm endpoint manual trigger (tùy chọn):

Create `src/modules/scenario-sender/scenario-sender.controller.ts`:
```typescript
import { Controller, Post } from '@nestjs/common';
import { ScenarioSenderCron } from './scenario-sender.cron';

@Controller('api/trigger')
export class ScenarioSenderController {
  constructor(private readonly cron: ScenarioSenderCron) {}

  @Post()
  async manualTrigger() {
    await this.cron.manualTrigger();
    return { message: 'Job triggered successfully' };
  }
}
```

Sau đó call:
```bash
curl -X POST http://localhost:3000/api/trigger
```

## 📊 Check Status Trong DB

```sql
-- Xem nodes đã gửi
SELECT id, text, status, message_id, created_at 
FROM comment_nodes 
WHERE status = 'sent'
ORDER BY created_at;

-- Xem nodes thất bại
SELECT id, text, status, modified_at
FROM comment_nodes
WHERE status = 'failed';
```

## ⚠️ Troubleshooting

### Lỗi: "Member has no scapper_url"
→ Cập nhật `members.scapper_url` (xem Bước 3)

### Lỗi: "Cannot connect to database"
→ Check `DATABASE_URL` trong `.env`

### Không có nodes được gửi
→ Check `status = 'approved'` và `parent_id IS NULL`

### Cron không chạy
→ Check `ENABLE_CRON=true` trong `.env`

## 🎉 Done!

Ứng dụng đang chạy và tự động kiểm tra scenarios mỗi 5 phút!


