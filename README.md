# IsRight 入口（本機副本）

網站：https://huangisright.github.io/　原始碼：huangisright/huangisright.github.io

## 怎麼更新

1. 改 `data.json`（分類的 items、未完成的 drafts、repos）。
2. 在這個資料夾跑 `python3 build.py`，會重產 `index.html` 與 `c/*.html`。
3. 推上 GitHub（或請 Claude 推）。

## 首頁的七扇門（2026-12-26 起）

首頁由 `home.py` 產生：上課、給學生、看紀錄、備課與行政、影片、生活、倉庫。每一頁只放一扇門，規則在 `door()`。
新增影片：在 `data.json` 的 `videos.items` 加一筆（`k` 是影片集頁面的代號，`g` 是分組）。

## 未完成 → 完成

確認某一頁完成後：把 `draft/<slug>.html` 搬到該分類的資料夾，再把它從 `drafts` 移到該分類的 `items`。

## 還在 Claude 上的試作（Claude 文件／簡報／設計，內容不在檔案裡）

- 金門有多大？等時線單元（Slides，金門等時線）　https://claude.ai/artifact/W1NkgYq4cESmHhaDHAYAC1
- 金門有多大？課程分享（Slides，金門等時線）　https://claude.ai/artifact/3eYLiFBc7udNdaamAmn2Rg
- 等時線單元規劃：從金城國中出發（Docs，金門等時線）　https://claude.ai/artifact/PLn6R5qFLG82PSNXTTiaWN
- 等時圈地圖：金門數學建模課程構想（Slides，金門等時線）　https://claude.ai/artifact/XytyPYvUDcdvc7LoupKFsv
- 密室逃脫在資優教育（Docs，密室逃脫）　https://claude.ai/artifact/CXvCfUG94XfKs6RXs7Qwqv
- 氣候變遷密室逃脫・示範密室規劃草案（Docs，密室逃脫）　https://claude.ai/artifact/CC9a33aDYoZ64FSpvhhMwf
- 氣候變遷密室逃脫｜列印道具（Design，密室逃脫）　https://claude.ai/artifact/7QCnVWaKaozwXhesHjtMfx
- 密室工坊使用教學（Docs，密室逃脫）　https://claude.ai/artifact/FF2kYRaUUx4q7hiiKsktac
- 密室工坊 v4 平台設計（Docs，密室逃脫）　https://claude.ai/artifact/LpwTr5vh4FAeHuAoseDDvd
- 推廣提案自我檢驗單（Docs，密室逃脫）　https://claude.ai/artifact/2UnAHPWyQnPD1PTcZHD3Mn
- 段考複習進度表（Design，數學教材）　https://claude.ai/artifact/PdKjfEoXCiHjnmyrNqMhPQ
- 國中講義檢視報告（Docs，數學教材）　https://claude.ai/artifact/YQqAtQ3UmJBnE4Qksw72hG
- 資優生 IGP 年度作業手冊（Docs，資優行政與科展）　https://claude.ai/artifact/Ba6CXYkmQE7UUJc6GCvQvM
- 科展與獨研發表檢核表（Docs，資優行政與科展）　https://claude.ai/artifact/6JgUXPbhTzy3W2LZcbJSQD
- 數學科展指導手冊（Docs，資優行政與科展）　https://claude.ai/artifact/WxoQqGhwVYdQ7pr4kxVR7a
- 讓孩子越來越獨立：資優班班級經營分享（Slides，資優行政與科展）　https://claude.ai/artifact/DkAbvYS9mQsU638LtfzBzt

## 待刪（舊版互動單元，新版已在 GitHub 互動探索站；你決定先保留）

- 把面積翻回邊長　https://claude.ai/artifact/21ghYy9JoK9h4gPT62Wjjk
- 把面積翻回邊長　https://claude.ai/artifact/RyWkR49S35cNng1aPnE2DP
- 把面積翻回邊長　https://claude.ai/artifact/Nc1hpVze9d7GLLcJzxkMgu
- 拆成乘法才看得見　https://claude.ai/artifact/K3MDTpkMKioYM2PZbzR41N
- 拆成乘法才看得見　https://claude.ai/artifact/AQY1vBUs4ouNaFi6HQzN7s
- 拆成乘法才看得見　https://claude.ai/artifact/7zFxXWXeyNcDEXqYjkmw2A
- 不是剛好　https://claude.ai/artifact/MvVvgNXjSwa7e9Cy4qvd3h
- 不是剛好　https://claude.ai/artifact/8kmUThFS4ycGkJsvvdus7W
- 不是剛好　https://claude.ai/artifact/3JGNUGptL5UNreRppVESNM
- 乘法公式的來時路與去向（另兩份重複）　https://claude.ai/artifact/FjKk9YFc4DcP4KkCrpjd94
- 乘法公式的來時路與去向（另兩份重複）　https://claude.ai/artifact/GCDDEZ6XNop6JT3bYPt76X
- 一條數線，兩把尺　https://claude.ai/artifact/LkAQ1L5LB99XVviZaqevqA
- 一條不夠　https://claude.ai/artifact/SJWVYg2nhEUZpnz3vsqEhQ
- 一個數不夠　https://claude.ai/artifact/RgdBwGPUufspXvbcTGXDSb
- 換一個基準看　https://claude.ai/artifact/XR2X7nPZNZNPNb87hYC99b
- 答案是一整段　https://claude.ai/artifact/WMZxjwULQenZR7WTdEX8hE
- 誰能代表大家　https://claude.ai/artifact/4E5wPDB2mWsSjRzL9kki9t
- 正對著看　https://claude.ai/artifact/L3GbGrevRjmCEi3hbBDns6
- 把十換成 x　https://claude.ai/artifact/Gkis1uF1riqzvAKDp5YFh9
- 不要乘，用數的　https://claude.ai/artifact/8ECThaZCBkzzRXCBhwerq8
- 變回你會解的樣子　https://claude.ai/artifact/MXEPHVEgLTaxmHdr4DUAww
- 中間的那個人在哪裡　https://claude.ai/artifact/YBWfEYuxfB1hXwxDS8FW1m
- 規則才是數列　https://claude.ai/artifact/8qBJmkdmDJzrKK2eQcaPoh
- 裡面有一個小的自己　https://claude.ai/artifact/N6tkMe91rnsG2BhWPAqhWJ
- 它不會改口　https://claude.ai/artifact/LAXkZT9uRvp9UWPUnFQWyv
- 那條線本來不在圖上　https://claude.ai/artifact/L3QrHznx23z54EJH2Rxmw4
- 兩個角就夠了　https://claude.ai/artifact/Cewn5LmWB5XRLgkhdfZvcE
- 同一條，搬了家　https://claude.ai/artifact/36KKCNkzyF9kN1wbCfG1DE
- 算出來之前，先問　https://claude.ai/artifact/RiXPg6rBEhfQCHGagn6SKm
- 多出來的那個方向　https://claude.ai/artifact/HwKJwUPmkwKavAVdLxVhFA

## 可安裝成 App（PWA）

- `manifest.webmanifest`、`icons/`、`sw.js` 讓入口可以在大屏、手機、電腦上「安裝」，有自己的圖示、全螢幕開啟。
- `sw.js` 採「網路優先」：有網路時一律拿最新版，順手存一份；斷網時拿存下來的。整個 huangisright.github.io（含 GiftedMath、explore-island）開過的頁面都能離線再開；登入與雲端資料不經過它。
- 每頁的 manifest／圖示連結由 `build.py` 的 `PWA_HEAD`、`PWA_JS` 產生。新增分類頁時，可把它加進 `sw.js` 的 `CORE`（不加也行，開過一次就會存）。
- 平常更新內容不用動 `sw.js`。只有改了 `sw.js` 本身的策略時，才把 `CACHE` 的版本號加一。
