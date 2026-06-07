# ERP 規劃師刷題網

這是一個純前端的 GitHub Pages 題庫網站，題目來源為 `ERP規劃師_參考題型202509_V06.pdf`。

## 內容

- 題目筆數：443 筆
- 章節數：14 章
- 題號範圍：1–441；PDF 內第 206 題與第 411 題各重複出現一次，因此網站以 206-1、206-2、411-1、411-2 區分。
- 功能：章節練習、總測驗、錯題區、答錯簡短原因、隨機出題、本機儲存錯題。

## GitHub Pages 部署方式

1. 建立一個新的 GitHub repository。
2. 將本資料夾內的 `index.html`、`style.css`、`app.js`、`questions.js`、`README.md` 全部上傳到 repository 根目錄。
3. 到 GitHub repository 的 `Settings` → `Pages`。
4. Source 選擇 `Deploy from a branch`，Branch 選 `main`，資料夾選 `/root`。
5. 等待 GitHub Pages 產生網址即可使用。

## 修改題庫

題庫資料集中在 `questions.js`。網站沒有使用後端資料庫，錯題紀錄會存在使用者瀏覽器的 localStorage。
