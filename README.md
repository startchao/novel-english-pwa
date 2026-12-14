# 小說英文學習 PWA

分級英文閱讀書架。每本書是一系列短篇故事，每課有單字、重點句、閱讀長文、單字卡和小測驗，從國一入門（L1）一路讀到英檢中級（L4）與多益閱讀（L5）。

iPhone 用 Safari 開啟後「分享 → 加入主畫面」即可。進度存在手機瀏覽器，不需登入；換手機前可在「進度備份」複製進度代碼。

## 檔案

- `index.html`：版面與樣式
- `app.js`：程式（書架、課程、測驗、生詞本、每日目標、進度備份）
- `books/catalog.json`：書單，決定書架上出現哪些書、放在哪一級
- `books/<id>.json`：一本書的全部課程
- `covers/`：封面圖（可省略，沒有封面時會顯示等級色塊）
- `sw.js`：離線快取，新增檔案時要加進 `ASSETS` 並把 `CACHE` 版本號加一

## 新增一本書

1. 照 `books/pip-and-me.json` 的格式寫一個新檔。每課欄位：
   - `n`、`title`、`zhTitle`
   - `words`：`en`、`pos`、`ipa`、`zh`、`exEn`、`exZh`（可加 `forms`）
   - `sentences`：`en`、`zh`（可加 `breakdown`）
   - `reading`：段落陣列，每段 `en`、`zh`
   - `gloss`：長文裡其他字的小寫原形 → 中文，讓孩子點任何字都查得到（可省略）
   - `quiz`：題庫，每題 `type`、`prompt`、`options`、`answer`（正確選項的索引）、`explain`，聽力題加 `speak`
2. 書本層級欄位：`quizCount`（每次測驗抽幾題，選項會自動打亂）、`hideZhDefault`（閱讀時預設先不顯示中文）、`passLine`（達標比例）。
3. 把書加進 `books/catalog.json`，並加進 `sw.js` 的 `ASSETS`。

題型 `type`：`meaning` 認字、`listen` 聽音選字、`cloze` 克漏字、`reading` 閱讀理解、`infer` 推論、`guess` 猜字義、`main` 主旨、`order` 排序。
