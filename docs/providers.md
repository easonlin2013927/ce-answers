# 供應商與自架 AI

本版提供 17 個連線選項，包含 OpenAI、Gemini、Claude、Mistral、Nebius、Groq、Together AI、Fireworks、OpenRouter、FreeAI、阿里雲 Qwen 國際／中國端點、Z.AI、Agnes AI，以及 Ollama、LM Studio 和自訂。並非涵蓋全世界每一家服務；其他 OpenAI 相容服務可透過自訂連線。

## FreeAI（freeai.com）

本版連接使用者指定的 **https://www.freeai.com/**，不是另一個 `free.ai` 服務。到 [Settings → API](https://www.freeai.com/settings/api) 建立 token，再在 ce-answers 選「FreeAI（freeai.com）」、貼上 token、按「抓取模型」、選擇通過圖片測試的模型並儲存。API Base URL 為 `https://www.freeai.com/api/v1`，使用 Bearer token、`GET /models` 及 `POST /chat/completions`。

依官方模型清單中的 capabilities 優先驗證明確支援 vision 的候選，排除明確不支援 vision 與僅選擇工具的模型；未標示能力者仍需圖片請求驗證，不直接當作可用模型。既有 12 個候選／約 20 秒上限及 24 小時快取規則仍適用，清單顯示時間是驗證或快取時間，不保證之後可用。

FreeAI 可能依容量將請求路由至不同底層模型，模型供應商會接收輸入，部分可能用於訓練；送出截圖前請查看其 [API 文件與隱私說明](https://www.freeai.com/docs)。此整合不承諾免費額度、容量、速度或圖片辨識品質。開發驗證使用模擬 API，未持有使用者 token 實測服務。

## 使用

選擇供應商 → 填入該服務的 API key → 抓取模型並實際測試圖片 → 選擇通過模型 → 儲存設定。服務是否提供圖片模型及帳戶權限會變動，不能只憑供應商品牌保證可用。仍維持每次最多驗證 12 個候選、約 20 秒，結果可能只涵蓋部分候選。

## 本機與 VM

自訂服務需提供 OpenAI 相容的 `GET /models` 與 `POST /chat/completions`，並支援訊息中的 `image_url` 圖片輸入。Base URL 應包含 API 前綴，不要填到 `/chat/completions`。

| 服務 | 範例 Base URL |
| --- | --- |
| Ollama | `http://127.0.0.1:11434/v1` |
| LM Studio | `http://127.0.0.1:1234/v1` |
| VM 上的 vLLM | `http://192.168.1.8:8000/v1` |
| HTTPS 自架服務 | `https://ai.example.com/v1` |

先啟動 API 伺服器並載入支援視覺的模型；純文字模型不能閱讀截圖。未設定驗證的服務可以不填 key。模型冷啟動或 CPU 推理較慢時，快速驗證可能逾時，請先暖機再抓取。

VM 網路需讓 Windows 主機能連到指定的埠；在 ce-answers 填 `localhost` 代表執行 ce-answers 的電腦，不是另一台 VM。公網服務請使用 HTTPS；若自行管理的遠端 HTTP 服務確實需要未加密傳輸，需明確勾選允許。URL 不可夾帶帳密或 key 查詢參數。改變自訂服務位址後不會自動沿用另一台伺服器的舊金鑰。

截圖直接送往所選服務或你輸入的自訂位址。各家帳戶、端點地區及金鑰不能混用；程式不會自動切換到其他供應商。

## API 參考

- [Mistral models](https://docs.mistral.ai/api/endpoint/models)
- [Nebius](https://docs.tokenfactory.nebius.com/quickstart)
- [Groq](https://console.groq.com/docs/openai)
- [Together](https://docs.together.ai/docs/inference/openai-compatibility)
- [Fireworks](https://docs.fireworks.ai/tools-sdks/openai-compatibility)
- [OpenRouter](https://openrouter.ai/docs/quickstart)
- [Qwen](https://www.alibabacloud.com/help/en/model-studio/compatibility-of-openai-with-dashscope)
- [Z.AI](https://docs.z.ai/)
- [Agnes 官方目錄](https://github.com/AgnesAI-Labs/AgnesAI-Models/blob/main/MODEL_CATALOG.md)
- [Ollama OpenAI 相容 API](https://docs.ollama.com/api/openai-compatibility)

Agnes 的模型清單端點若未提供，程式會以官方文件的文字／視覺模型作為測試候選；這些候選不會直接進入選單，仍需以使用者金鑰通過圖片請求。
