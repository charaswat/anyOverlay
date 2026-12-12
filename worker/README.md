# anyOverlay Cache Worker (Cloudflare Workers)

เว็บ Worker ตัวเดียวที่ใช้ **1 Cron Trigger** ทยอยยิง Open-Meteo (`icon_seamless`) ทีละ 1 เลเยอร์ทุก 2 นาที สำหรับกริด **0.30° เฉพาะประเทศไทย + กันชนขอบ 10 กม. (556 จุด/เลเยอร์)**

## ตารางเวลา Cron อัตโนมัติ (วันละ 2 รอบ)
- **รอบเช้า (06:00–06:12 น. เวลาไทย)**: `:00` (900 hPa) → `:02` (700) → `:04` (600) → `:06` (500) → `:08` (400) → `:10` (300) → `:12` (200)
- **รอบเย็น (18:00–18:12 น. เวลาไทย)**: ไล่ครบ 7 เลเยอร์แบบเดียวกัน
- ใช้โควตา Open-Meteo = `556 × 7 × 2 = 7,784 calls/วัน` (ไม่เกิน 600 calls/นาที และ 5,000 calls/ชม.)

## วิธีทดสอบในเครื่องและขึ้น Cloudflare
1. เข้าโฟลเดอร์ `worker` แล้วติดตั้ง Wrangler (ถ้ายังไม่มี):
   ```bash
   npm install
   ```
2. สร้าง KV Namespace:
   ```bash
   npx wrangler kv namespace create CACHE_KV
   ```
   นำ `id` ที่ได้ไปใส่ใน `wrangler.toml` ตรง `YOUR_KV_NAMESPACE_ID`
3. ทดสอบในเครื่อง (Localhost):
   ```bash
   npx wrangler dev --test-scheduled
   ```
   - ทดสอบสั่งดึง 1 เลเยอร์ (เช่น 900 hPa): เปิดเบราว์เซอร์หรือยิงไปที่ `http://127.0.0.1:8787/api/admin/trigger?level=900`
   - ดูสถานะแคช: `http://127.0.0.1:8787/api/cache/status`
   - ดึงข้อมูลเลเยอร์ 900 hPa: `http://127.0.0.1:8787/api/cache/layer/900`
4. Deploy ขึ้น Cloudflare:
   ```bash
   npx wrangler deploy
   ```
5. นำ URL ของ Worker (เช่น `https://anyoverlay-cache-worker.<user>.workers.dev`) ไปเชื่อมกับเว็บหลักผ่าน `ECD_MASTER_CACHE.syncFromCloudflare(workerUrl)` ได้เลย
