<p align="center"><img src="public/brand/wordmark.svg" alt="ce-answers" width="640"></p>

# ce-answers

v0.2.2 修正桌面流程與 Mac 權限復原：本機截圖測試、一鍵重啟、診斷資訊、框選／截圖卡住、通知失敗與設定儲存。詳見 [檢查結果與驗證範圍](docs/v0.2.2-audit.md)。

v0.2.1 新增 FreeAI（freeai.com）供應商，支援 token、模型抓取與圖片驗證。設定方式見 [供應商說明](docs/providers.md#freeaifreeaicom)。

v0.2.0：Windows／Mac 共用框選題目、限流倒數、驗證快取、可調通知、追問與練習、搜尋收藏、模型速度比較，以及下載／安裝兩次確認更新。詳見 [使用說明](docs/v0.2.0.md)。

v0.2.0 新增預設快速回答、回答耗時顯示，以及需確認的「全部刪除」紀錄功能。3 秒是速度目標，並非保證；詳見 [回答速度與清除紀錄](docs/performance.md)。

Windows／macOS 桌面 AI 解題助手。按 **Ctrl+Enter** 擷取滑鼠所在的螢幕，使用自己的 AI API key 取得答案，並接收桌面回答通知。

## 第一版

- 三步設定精靈：自訂快捷鍵、AI 供應商與金鑰、操作與資料傳送教學。
- OpenAI Responses、Google Gemini、Anthropic Claude 圖片輸入，可自訂模型。
- Windows 加密保存憑證、系統匣常駐、暫停快捷鍵、開機啟動選項。
- 繁體中文深色介面、動畫及減少動畫偏好。題目截圖與完整回答會在本機加密保存，直到使用者手動刪除。

## 下載與安裝

前往此儲存庫的 **Actions → Windows installer → 成功的執行 → Artifacts**，下載 `ce-answers-windows-v0.2.2`，解壓縮並執行 `ce-answers-Setup-0.2.2.exe`。僅在建置成功後才有安裝檔。本版未簽署，Windows 可能顯示未知發行者。

支援 Windows 10/11 x64。安裝後開啟設定精靈，選擇快捷鍵、填入支援圖片模型的 API key，完成資料傳送說明。關閉視窗會繼續常駐，可從系統匣結束程式。通知被勿擾模式隱藏時，可打開「回答紀錄」。

截圖可能含有螢幕上的其他資料，僅在按鍵時擷取並直接傳送所選供應商。不持續錄影；題目截圖與回答在本機加密保存，不經本專案伺服器；供應商依其資料政策處理請求。API 用量由供應商收費，通常與聊天訂閱分開。AI 答案可能有誤。

## 開發

需要 Node.js 22+。在 Windows 執行：

```sh
npm install
npm test
npm run dev
npm run dist:win
```

安裝程式輸出至 `release/`。第一次安裝依賴和打包需能連線 npm、Electron 與 electron-builder 下載站。`npm run build` 執行 TypeScript 檢查與正式介面建置。原生擷取及通知須在 Windows 桌面環境驗證；真實 AI 測試需自行提供金鑰。

設定儲存在 Electron `userData/settings.json`，key 經 Windows DPAPI 加密，無法解密時須重新輸入。不要將個人設定或金鑰提交到版本控制。

## 架構

`electron/main.cjs` 管理作業系統整合；`providers.cjs` 管理官方 API；`settings.cjs` 管理加密與原子寫入；`src/` 為 sandbox 內的 React 介面。設定頁不取得已保存的明文 key。IPC 限定主視窗及允許的方法，禁止外部導覽。

模型選單在抓取成功前保持空白。抓取模型時最多驗證 12 個候選、3 個並行、總等待約 20 秒；僅顯示當下小型圖片請求成功且有文字回覆的模型。未測試或逾時不代表模型永遠不可用。測試不擷取螢幕，但會產生供應商 API 用量與可能的費用。

按下解題快捷鍵後，系統匣圖示會立即轉動，提示顯示擷取或 AI 解題狀態，成功與失敗時停止。Windows 決定圖示位置；若在隱藏圖示區，可從工作列的向上箭頭將 ce-answers 拖到 OneDrive 附近。截圖上限為 1920×1080，回答先給答案再簡短說明；AI 請求最多等待 30 秒，實際速度受模型與網路影響。

## v0.2.0
偏好設定提供「檢查更新 → 下載更新 → 安裝更新並重新啟動」，下載進度由更新器回報。只在使用者選擇安裝後重新啟動，保留 userData 設定。v0.1.5 與更早版本需手動安裝一次本版，之後即可使用更新功能。
完成設定後隱藏「開始使用」。抓取模型時會開啟獨立進度視窗，顯示取得清單、圖片驗證、完成數量及結果；先前的 20 秒限時及最多 12 個模型限制維持。

Logo 向量原稿及色彩規範請見 [視覺識別](docs/brand.md)。程式更新已獨立到側邊欄的「程式更新」。

## 問題回報與功能建議
使用程式側邊欄的「GitHub 專案」或「回報問題／提出建議」；也可直接開啟 [Issue 表單](https://github.com/easonlin2013927/ce-answers/issues/new/choose)。提供版本與重現步驟，不要公開 API key。參與開發請見 [CONTRIBUTING](CONTRIBUTING.md)，處理流程請見 [Issue 指南](docs/issues.md)。
更新檢查使用直接版本檔來源，介面最多等待 8 秒，逾時可重試或開啟 GitHub 下載頁。下載期間仍呈現實際下載進度。

## 更多供應商與自架 AI
提供 17 個連線選項，包含 Agnes AI、各地雲端服務、Ollama、LM Studio 與自訂 OpenAI 相容 API。自架 API 可不填金鑰，支援 VM／區域網路位址；只有圖片測試通過的模型才列出。設定方式與各家文件請見 [供應商指南](docs/providers.md)。

## 回答紀錄
從 v0.2.0 起，成功取得的回答會自動保存在 Windows userData/history 中，包含當時的題目截圖、時間、供應商、模型與完整回答。截圖與文字使用 Windows 加密，不會隨重開或正常更新自動刪除。每頁顯示 30 筆，只在查看單筆時讀取截圖。
每筆的「刪除 → 確認刪除」會移除回答與截圖。不提供自動到期清理。若磁碟寫入或加密失敗，會顯示未保存的回答與錯誤提示；請先複製內容。舊版關閉後已清除的答案無法還原。

## Mac 預覽版
提供 macOS 12+ 的 Apple Silicon（arm64）與 Intel（x64）DMG／ZIP。採免費 ad-hoc 簽章，未經 Apple Developer ID 公證；首次開啟需要使用者依系統設定核准，並允許螢幕錄製。Mac 提供下載與安裝兩次確認的更新流程，也保留手動下載方式。詳見 [Mac 安裝、權限及更新指南](docs/macos.md)。

Mac 使用者建議優先下載 **mac-universal.dmg 通用版**，同時含 Apple Silicon 與 Intel 原生架構。發布前會直接檢查 DMG／ZIP 裡的主程式、Framework、Helper 架構，避免只靠檔名判斷。macOS 11 不受目前執行環境支援。
