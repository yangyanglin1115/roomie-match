# 宿配 Roomie｜大學生租屋室友配對平台（正式多人版）

專為台灣大學生合租情境打造的真實多人室友配對平台，結合 **生活習慣合拍測驗**、**Tinder／探探風格滑卡互動** 與 **Supabase 雲端後端（Auth、PostgreSQL、RLS、Storage、Realtime）**。

## 公開檢視網站

- **線上正式網址**：https://yangyanglin1115.github.io/roomie-match/

## 核心功能與架構

- **開放 Email 註冊 ＋ `.edu.tw` 自動認證**：任何人皆可使用 Email 註冊登入；若使用 `.edu.tw` 學校信箱，資料庫觸發器將自動核發「✓ 學生認證」徽章（用戶無法從前端竄改）。
- **純真實使用者配對池**：滑卡區僅顯示真實註冊且開啟曝光（`is_visible = true`）的用戶，並自動排除自己、已滑過對象與封鎖名單。
- **6 題室友合拍度測驗**：依作息、整潔、訪客界線、冷氣音量、月租預算與學區偏好加權計算合拍度並雲端同步。
- **大頭貼雲端上傳與曝光開關**：支援上傳 JPG/PNG/WebP 至 Supabase Storage（上限 5MB）；找到室友後可隨時關閉「公開顯示我的室友卡片」。
- **即時雙向配對與 Realtime 聊天室**：雙方右滑或超合拍即由資料庫原子化建立配對紀錄，聊天訊息透過 Supabase Realtime 即時同步，並內建 **`📅 約看房`** 邀請卡片與 **檢舉／封鎖** 安全機制。
- **隱私與安全保護（RLS）**：所有資料表皆啟用 Row Level Security，僅配對成功雙方可讀寫彼此的聊天訊息。

## 技術棧

- **前端**：HTML / CSS / Vanilla JS（GitHub Pages 靜態託管，RWD 雙端支援）
- **後端與資料庫**：Supabase（PostgreSQL 17、Auth、Storage、Realtime）
