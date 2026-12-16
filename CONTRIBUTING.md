# 參與 ce-answers

請從 [Issue 表單](https://github.com/easonlin2013927/ce-answers/issues/new/choose) 選擇錯誤回報、功能建議或使用協助。先搜尋現有回報；同一個 Issue 聚焦一個問題。補充資料時回覆原 Issue，避免重複建立。

錯誤回報請提供版本、Windows 版本、重現步驟、預期／實際結果與錯誤文字。不要公開 API key、私人截圖或 userData 設定檔。若金鑰已外洩，先至供應商撤銷；刪除公開文字無法撤回他人已看過的內容。

程式變更請先說明問題與預期行為。開發需 Node.js 22+，執行 `npm install`、`npm test`、`npm run build`；Windows 整合需執行 `npm run dist:win` 與 `npx electron scripts/smoke.cjs`。不要提交個人金鑰、node_modules 或生成的安裝檔。

PR 說明應包含具體行為、關聯 Issue（例如 `Fixes #123`）、驗證結果及介面變更截圖。請友善討論、尊重不同經驗，不進行人身攻擊。

分類與追蹤方式請見 [Issue 處理指南](docs/issues.md)。
