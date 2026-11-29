# 公式アカウント移行まとめ

- 移行具合を可視化すると移行の促進になるのは明らかなのに、目の前の表だけ見て満足して手伝ってくれない人が大半
    - フォームから投稿しても直接インセンティブがあるわけでもない
    - Notion に参加してチェックするのは敷居が高すぎる
    - 自分の興味のない分野まで見るのは億劫
    - 一部の人たちに負荷がかかりすぎる
- 分野ごとに自治してもらい、あなたが興味を持つ分野が整えられてないのは手伝ってくれないから、というのも含めてすべて分野単位で可視化する

## 表側のデータ配信

表側は Supabase を直接見ず、`scripts/fetchAccountList.ts` が生成し GitHub `data` ブランチに置く JSON を配信している（`src/lib/fetchData.ts`）。DB 負荷は管理側に集中している。

## ローカルの開発環境

### 初期化

```bash
npm install
cp .env.local.example .env.local
# .env.local を編集して各キーを設定
```

> **注意**: 本番に接続するときは `.env.production.op` を使う。値は 1Password の `Automation/bluesky-official-accounts` にある。
>
> ```bash
> op run --env-file=.env.production.op -- npm run db:push
> ```

### 開発環境の起動

DB と Next.js は別々に起動します。

```bash
npm run db:start
npm run dev
```

### テスト

```bash
npm test
```

### ビルド

```bash
npm run build
```

## ローカルのDB操作

### 停止

```bash
npm run db:stop
```

### 空にしつつスキーマ適用

```bash
npm run db:reset
```
