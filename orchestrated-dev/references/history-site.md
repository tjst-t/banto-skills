# HTML の資料（全体像・機能一覧・日ごとの開発状況）

開発の状況を、エンジニアがブラウザで読める静的な HTML の資料として持ち、常設の Fork が毎日更新する。この Skill の `assets/history/` に、資料の一式（スクリプトとひな形）を同梱している。導入先のリポジトリにコピーし、設定ファイル 1 つを書いて使う。設定の記入例は `examples/history.config.example.json`。

## 同梱しているもの

`assets/history/` をそのまま導入先の資料のフォルダ（既定 `docs/history/`）にコピーする。ファイルを開くだけで表示でき、外部の CDN・フォント・スクリプトは使わない（`file://` でも動く）。

| ファイル | 内容 |
|---|---|
| `history.config.json` | Project ごとの値（題・タイムゾーン・開始日・領域の区分と色・Backlog の読み方・集計する数値）。`<…>` と例の値を書き換える |
| `README.md` | 資料のフォルダに置く手順書のひな形（構成・設定・毎日の更新の手順・書き方）。`<…>` を Project の値にする。自動化の指示はこれを読ませる |
| `index.html` | トップページ。左に月で折りたためる日付の一覧、右に選んだページ。日を足しても編集しない |
| `pages/top.html` | 全体像のひな形。構成図は「ここに書く」の最小の例、数値と推移は `assets/stats.js` から自動で入る |
| `pages/features.html` | 機能一覧のひな形。領域ごとの節に機能のカードを並べると、タイル・目次・件数は `assets/features.js` が作る |
| `pages/_template.html` | 日ごとのページのひな形（構成図・シーケンス図・前後の比較・状態遷移の SVG の要素の例） |
| `assets/` | 共通のスタイル（`style.css`）と、一覧・ページ・全体像・機能一覧のスクリプト。`config.js`・`areas.css`・`stats.js` は `collect.py` が書き出す |
| `tools/collect.py` | 材料を集めるスクリプト（Python 3.9 以上の標準ライブラリだけ）。`config`・`days`・`missing`・`day`・`areas`・`setday`・`stats` |
| `tools/page-brief.md` | 日ごとのページをサブエージェントに書かせるときの指示のひな形 |
| `tools/layout-check.js` | 図の文字のはみ出しと重なりを確認する、ブラウザで実行するスクリプト |

Skill のファイルは導入先で直接実行できないことがあるので、必ずコピーしてから使う。コピーしたあとは導入先のファイルとして直してよい（Skill の側を変えても自動では反映されない）。

## 最初に作るとき

1. **常設の Fork を立てる**：`delegate_forks` で「開発の履歴」の Fork を立て、worktree とブランチ（例 `.worktrees/history`・`history`）を持たせる。以下はその Fork が行う
2. **コピーする**：Skill の `assets/history/` の内容を、worktree の `docs/history/` にコピーする（例 `mkdir -p docs/history && cp -r <Skill のパス>/assets/history/. docs/history/`。Skill のファイルが手元にない環境では、Skill のリソースを読んで同じ構成で書き出す）
3. **設定を書く**：`docs/history/history.config.json` を Project に合わせる
   - `title`・`project`・`timezone`・`startDate`（開発の開始の日）・`ref`
   - `areas`：領域の区分を 5〜8 個。`key`（英小文字・数字）・`name`・`color`・`colorDark`・`paths`（その領域に入るパスの前置きか glob。当たったもののうち最も長いパターンの領域になる）。文書・テストの基盤などは `weight` を小さく（例 0.25）し、どれにも当たらないパスの行き先に `"default": true` を付ける
   - `backlog`：Banto の Backlog を git のブランチに保存している場合は `{"gitRef": "<ブランチ>", "path": "<ファイル>"}`、作業ツリーのファイルなら `{"file": "<パス>"}`、使わなければ `null`
   - `stats`：行数の区分（`lines`）、パスの数（`counts`。例：バイナリの数、E2E の段階の数）、数えるタグ（`tags`）、全体像の推移のグラフの定義（`trend`）。例は `examples/history.config.example.json`
4. **設定を反映して確認する**：`python3 -I docs/history/tools/collect.py config`（`assets/config.js` と `assets/areas.css` を書き出す）→ `collect.py days`（日ごとのコミット数が出ること）→ `collect.py stats`
5. **README を書く**：`docs/history/README.md` の `<…>` を Project の値にする（worktree・用語の確認のコマンド・コミットメッセージの決まり・仕様のマスターの文書・領域の表）。`tools/page-brief.md` の `<…>` も同じく書き換える
6. **ひな形の例を書き換える**：`pages/_template.html`・`top.html`・`features.html` の領域のクラス（例の `core`・`data`・`ui`・`dev`）を設定の `areas` のキーにする
7. **最初のページを作る**：開発の開始の日から今日まで、`collect.py day <日付>` の材料からページを書き、`collect.py setday` で一覧に登録する（日数が多ければサブエージェントに日ごとに書かせる。指示は `tools/page-brief.md`）。続いて全体像（`top.html` の構成図・概要・主な流れ・コンポーネント）と機能一覧（`features.html` のカード）を書く
8. **配信する**：`startService` で静的に配信する（例 `python3 -m http.server <ポート> --directory docs/history`。ポートはほかのサービスと重ならないものにする）。ブラウザで一覧・ページの切り替え・全体像・機能一覧を開き、コンソールにエラーがないこと、`tools/layout-check.js` で図の文字のはみ出しがないことを確認する。人が外から見る必要があれば `publishService` で公開を申請する（公開は人が承認する）
9. **main に入れる**：資料のフォルダだけの文書のコミットにし、Project のマージの決まりに従う
10. **毎日の更新の自動化を作る**：下のひな形

## 書き方

書き方の決まりは、同梱の `README.md` の「書き方」にある（導入先の README としてそのまま使う）。要点は次のとおり。

### 全体像（top）

- いまの構成を 1 枚の図にする（コンポーネント・役割・ネットワークの面・プロセス）。その下に、主な数値・推移（自動）、主な流れ、コンポーネントの一覧を置く
- 新しいコンポーネント・役割・プロセスが増えた日に、図と説明を更新する。数値は毎日 `collect.py stats` で更新する

### 機能一覧（features）

- いま持っている機能を領域ごとに並べ、実装済み・一部（`.feat.partial`）・これから に分ける
- 実装の有無は、仕様ではなくコード（API の経路の一覧、コマンド、テスト）で確認して書く
- 基準の commit をページに書く。機能が入った・変わった日に更新し、区分も見直す

### 日ごとのページ（Daily）

- 1 日を「追加された機能」「修正されたバグ」「設計の決定」に分ける。該当がない区分は省く。変更のない日はページを作らない
  - 追加された機能：課題 → 仕組み → 理由（採らなかった案があればそれも）
  - 修正されたバグ：症状 → 原因 → 修正。原因と修正は図にする（シーケンス図・タイムライン・前後の比較）
  - 設計の決定：論点 → 決定 → 理由
- 粒度は、エンジニアが仕組みを理解できる程度。重要なものを選んで詳しく書き、細かいものはまとめて 1 件にする
- 各項目に、関連の commit・Backlog の番号・仕様の節を添える
- ページの末尾に、その日の全コミットの一覧（ハッシュ・時刻・自分で書いた短い要約）を置く
- 日はコミットの作成日時で分ける。Fork のブランチで書いてあとでマージしたコミットは作成した日に入るので、`collect.py days` の「ページに載っていないコミット」で過去のページへの追記を確認する

### 共通

- 事実だけを書く。git の履歴・Backlog・仕様と検討の記録から確認できないことは書かないか、「推定」と書く
- 秘密（鍵・トークン・パスワード）と個人のメールアドレスを載せない
- 図はインラインの SVG。色はスタイルのクラス（領域は `areas.css`）で付け、ライトとダークの両方で読めるようにする。文字が箱からはみ出さないことを確認する
- 言葉づかいは Project の用語表に従う

## 毎日の更新の自動化のひな形

`create_automation` で常設の Fork 宛てに作る（作成には人の承認が要る）。

- source：`{ kind: "time", timeZone: "<タイムゾーン>", repeat: { kind: "daily", time: "23:55" } }`
- target：`{ kind: "thread", threadId: "<常設の Fork の id>" }`

```
毎日の「開発の履歴の更新」です。前の会話を覚えていなくても、次の手順で実行してください。

■ 目的
<Project 名>（リポジトリ <パス>）の開発の履歴を説明する静的な HTML の資料 <docs/history/> を、main の最新に合わせて更新する。トップページは index.html、全体像は pages/top.html、機能一覧は pages/features.html、日ごとのページは pages/<日付>.html。手順と書き方の決まりは <docs/history/README.md> にある。最初にそれを読み、そのとおりに行う。

■ 手順（要約）
1. worktree <場所>（ブランチ <history>）で作業する。なければ main から作り、あれば main に rebase する。main の作業ツリーでは編集しない。
2. python3 -I <docs/history>/tools/collect.py days で、抜けている日（今日を含む）と、ページに載っていないコミットがある日を確認する。足すものがなければページは作らず、collect.py stats で数値だけ更新して終わる。
3. 足りない日ごとに collect.py day <日付> で材料を集め、pages/_template.html からページを書く。追加された機能・修正されたバグ・設計の決定に分け、図で示す。事実だけを書く。コミットの多い日はサブエージェントに書かせてよい（指示は tools/page-brief.md）。
4. collect.py setday で一覧に登録し、collect.py stats で集計を更新する。
5. その日に全体像が変わる変更があれば pages/top.html を、機能が入った・変わったなら pages/features.html を更新する（基準の commit と区分も）。
6. 表示を確認する：ローカルで配信してブラウザで開き、一覧の折りたたみ・ページの切り替え・新しいページの見た目・コンソールのエラー・tools/layout-check.js（図の文字のはみ出しと重なり）を確認する。
7. 用語の確認（<コマンド>）が通ること。秘密と個人のメールアドレスを載せない。
8. main へマージする：資料のフォルダだけの文書のコミットにし、<コミットメッセージの決まり> を守る。rebase のあと、差分が資料のフォルダだけを指すことを確認してから、main の作業ツリーで git merge --ff-only。製品のコードと仕様は変更しない。main の履歴は書き換えない。
9. 最後に report_turn で、足した日・更新した日・ページの数・確認したことと未確認のことを短く残す。

■ 判断
確認・判断が要るときは人に直接聞かず、Base Thread（threadId <Base の id>）に send_message で上げる。資料の外の問題（仕様と実装の不一致など）に気づいたら Base に知らせる（自分では製品のコードや仕様を変更しない）。
```
