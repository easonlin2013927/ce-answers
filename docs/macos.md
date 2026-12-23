# 免費 Mac 預覽版

v0.2.2 加入權限復原、本機截圖測試與不含私人內容的診斷資訊。若已授權仍出錯，請依 [疑難排解步驟](v0.2.2-audit.md) 從 Applications 重新開啟、完整重啟並測試；關閉視窗只會隱藏程式。

v0.2.0 起提供程式內下載與確認後安裝，舊版需先手動升級一次。下文的手動方式仍可作為備援；新版流程及注意事項見 [v0.2.0 說明](v0.2.0.md)。

支援 macOS 12 或以上（Electron 執行環境的最低需求）。建議優先下載 `mac-universal.dmg` 通用版，內含 Apple Silicon arm64 與 Intel x86_64 原生執行檔，不需安裝 Rosetta。也保留較小的 `mac-arm64.dmg` 與 `mac-x64.dmg`。

## 安裝與第一次啟動

1. 優先下載 Universal 通用版 DMG，開啟並將 ce-answers 拖到 Applications。
2. 本版採免費 ad-hoc 簽章，未使用 Apple Developer ID 或 Apple 公證。若被系統阻擋，請依 [Apple 的說明](https://support.apple.com/en-us/102445)，在「系統設定 → 隱私權與安全性」核准「仍要打開」。公司或學校管理的 Mac 可能不允許這樣開啟。
3. 開啟設定精靈，設定快捷鍵、供應商及模型。
4. 在教學或偏好設定頁，點選「開啟螢幕錄製設定」，到「隱私權與安全性 → 螢幕與系統音訊錄製／螢幕錄製」允許 ce-answers。授權後結束並重開程式，再按「重新檢查權限」。
5. 顯示題目後按 Ctrl+Enter；也可設定 ⌘ Command 組合鍵。選單列圖示會在解題時轉動。

## 更新與資料

舊版／備援手動更新：在「程式更新」檢查版本，下載對應晶片的安裝包，從選單列結束程式，再替換 Applications 裡的 app。不要刪除 `~/Library/Application Support/ce-answers`；這裡保存設定和加密回答紀錄。

金鑰和紀錄使用 macOS Keychain 所支援的系統加密。不同版本的 ad-hoc 簽章可能再次觸發 Keychain 授權，請勿選擇刪除或重設加密資料。Windows 的 DPAPI 加密檔不能直接複製到 Mac 使用。

## 驗證範圍

GitHub Actions 分別於 Apple Silicon 與 Intel runner 執行測試、打包、ad-hoc 簽章檢查和打包後啟動檢查。CI 不會替真人核准螢幕錄製，也不會呼叫付費 AI；實際截圖、通知、權限首次授權及更新後 Keychain 授權仍須在使用者的 Mac 驗證。

建置：在 Mac 執行 `npm install`、`npm test`、`npm run dist:mac -- --arm64` 或 `--x64`。不需 Apple 開發者付費帳號。

## v0.1.13 修正（Issue #1、#2）
權限區會顯示目前授權狀態與按鈕處理進度；已拒絕時再次請求會開啟系統設定，不再無聲返回。首次完成設定需先取得螢幕錄製授權。
免費 ad-hoc Mac 版使用應用程式自己的桌面回答通知，不依賴 macOS 原生通知橫幅。答案完成後顯示於游標所在螢幕右下角，不搶焦點，15 秒後收起；可關閉或開啟回答紀錄。這類提示不會留在系統通知中心。

## Apple Silicon 相容性檢查
如果提示「macOS 28 將無法使用」，這是 Intel 程式依賴 Rosetta 的相容性警告。Apple Silicon 使用者請結束舊程式，安裝 Universal 或 arm64 版本，替換 Applications 裡的舊版；不要下載 x64。也請在 Finder 的「取得資訊」確認未勾選「使用 Rosetta 打開」（若有此選項）。參閱 [Apple 說明](https://support.apple.com/en-us/102527)。這不代表本版已在未來 macOS 28 完成相容性測試。
Mac 安裝包的檔名不作為架構驗證依據。發布前會對主程式、Electron Framework 與 Helper 執行 lipo 架構檢查，並檢查最終 DMG／ZIP 裡的檔案。Universal 必須同時包含 arm64 與 x86_64。
舊版最低系統設定為 macOS 13，現已移除這個過度限制；macOS 11 不受目前 Electron 支援。架構檢查與啟動測試在 macOS 15 runner 執行，不代表已於所有 macOS 12+ 系統實測。
「架構不支援／系統版本不符」與「無法驗證開發者／程式受安全性阻擋」是不同問題；遇到錯誤請回報完整訊息、檔名、晶片與 macOS 版本。
