# Issue 處理指南

## 回報入口

應用程式的「回報問題／提出建議」按鈕與 GitHub 的 New issue 都會進入相同表單。錯誤表單要求版本、Windows、功能位置、步驟及預期／實際結果；功能建議要求問題與期望行為。不要將安全漏洞細節、API key 或私人資料公開。

## 維護流程

1. 新增／重開的 Issue 自動加上 `needs-triage`。
2. 維護者檢查重複回報，選擇類型、`area:*` 與優先度；重複時連結原回報並以 duplicate 關閉。
3. 資訊不足時改用 `needs-info`，具體指出所需資訊；確認問題後移除等待標籤並加上 `confirmed`。
4. 開始處理時加上 `in-progress` 並指定負責人，將實作 PR 連結到 Issue。
5. 修正合併且驗證通過後，註明修正版本並關閉；仍可重現時以版本及步驟重開。

不自動承諾回覆時限，也不因時間經過就自動關閉問題。`priority: high` 用於核心功能失效或廣泛影響，不等同已排定發布日期。

## 標籤與自動化

`.github/workflows/issues.yml` 以最小 `issues: write` 權限建立分類標籤並標記待分類回報。不執行 Issue 內的文字、不讀取金鑰，也不自動張貼回覆。可在 Actions 手動執行初始化；修改表單／工作流程時也會執行。維護者使用 GitHub 搜尋、篩選、指派與 milestone 追蹤版本工作。

篩選範例：`is:issue is:open label:needs-triage`、`is:issue is:open label:"area: updates"`、`is:issue is:open label:in-progress`。
