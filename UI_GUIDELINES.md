# UI 実装ガイドライン

このリポジトリで UI を実装するときの規約。Figma からの実装手順そのものは
`.claude/skills/figma-to-code/SKILL.md`（汎用）にあり、この文書は**プロダクト固有の事実**だけを扱う。

---

## ファイル配置

- コンポーネントは co-located: `src/components/Name.tsx` + `src/components/Name.module.scss`
- SCSS の先頭は必ず `@import 'src/_mixin';`
- ページは `src/app/**/page.tsx` + `page.module.scss`

CSS Modules のクラス名は実行時に `<File>-module-scss-module__<hash>__<name>` になる。
DOM から要素を引くときは `[...el.classList].some(c => c.endsWith('__' + name))`。

## 色

**色は必ず `var(--color-*)` トークンを使う**（`src/globals.scss` の `:root`、3-53行）。生の hex を書かない。
無い色は globals.scss に追加する（命名は既存の numbering に寄せる）。

| 用途 | トークン |
|---|---|
| ブランド青・分野アイコン | `--color-primary` #1185fe |
| リンク文字・分野見出し | `--color-link` #406387 |
| 本文 | `--color-black` #454545 |
| 補助文字・非アクティブ地 | `--color-black-lighter` #888888 |
| 罫線・タブ帯地 | `--color-black-lighter2` #e5e5e5 |
| チップ地・非アクティブ文字 | `--color-black-lighter3` #f9f9f9 |
| 数値指標（赤） | `--color-attention` #ef294a |

モデレーション面の緑系（Figma 由来・命名は暫定）:
`--color-secondary-mid` #4eb99d（カード4px枠・アクティブタブ）/ `--color-secondary-pale` #a3d6c9（注意書き枠）/
`--color-secondary-darker` #05664e（注意書き本文）/ `--color-secondary-bg` #e0f1ed（面の背景・区切り線）

**色の役割分担**: 分野（カテゴリ）は青系＝表側の一覧と共有するアイデンティティ。
モデレーション固有の操作・状態は緑系。数値は赤（`StatChip` の規約）。

## ブレークポイント

`src/_mixin.scss` の `mq()` を使う。実質 2 段運用（`pc` はほぼ未使用）。

```scss
@include mq(s)  // max-width: 799px
@include mq(l)  // min-width: 800px
@include mq(pc) // min-width: 1280px
```

**コンテナ幅の上限はブレークポイントを跨いで変えない。** モデレーション面の本文カラムは
常に `width:100%; max-width:700px; margin:0 auto`、外側は `padding: 0 10px`。
こうすると 799px と 800px でコンテナ幅が両方 700px になり、**切り替わるのは列数だけ**になる。
`mq(l)` の中で `max-width` を変えると境界で幅が跳ねる（340→700 など）。

- 980px 幅のとき、上記の指定で左右余白は (980−700)/2 = **140px** となり Figma の `padding 60px 140px` と一致する
- ヘッダー高さは `--height-globalheader`（51px）。`.main` 相当は `padding-top` でこれを空ける

## SCSS の規約

- **枠線は `border` でなく `box-shadow: inset 0 0 0 Npx var(--...)`。**
  Figma の stroke はレイアウト寸法に乗らないので、`border` にすると高さ・幅が増えて以降が全部ずれる。
  `TeamBlock` / `UserBlock` / `FieldChips` がこの方式。
### 単位 ── font-size は rem、箱と文字は一緒にスケールさせる

このリポジトリの慣習は **rem**（`font-size` を rem で書いているファイルが 23、px は 0）。
Figma から起こしたコンポーネントもこれに合わせる。rem の値は `src/_mixin.scss` の `rem()` に Figma の px を渡して書く（`font-size: rem(13px);` → `0.8125rem`）。
ソースには Figma の値がそのまま残り、出力は rem になるので、Figma との突き合わせとブラウザの文字サイズ設定への追従を両立できる。`0.8125rem` を手で書いたり、px をコメントで書き添えたりしない。

**原則: 文字を含む「固定寸法」を px のまま残さない。** 文字だけ rem にして箱を px で固定すると、
ユーザーがブラウザの既定フォントサイズを上げたとき文字だけ伸びて溢れる
（実測: root 20px で `height:20px` のチップの中身が 25px になり 5px はみ出した）。

| 対象 | 単位 |
|---|---|
| `font-size` | **rem** |
| 文字を含む固定寸法（アバターの円、タブ幅、ラベル幅、`line-height` の px 指定） | **rem** |
| `padding` / `gap` / `border` / 罫線の太さ | **px でよい**（箱がハグ/auto なら文字と一緒に伸びる） |
| ページのレイアウト幅（`max-width: 700px` 等） | **px でよい**（Figma のキャンバス由来の設計値） |

**そもそも固定寸法が不要なことが多い。** 消せるなら消すのが最善:
- チップの `height: 20px` は冗長（`count` の `rem(20px)` × line-height 1 が既に 20px を作る）→ 削除
- タブの `height: 36px` は `padding: 10px 0` ＋ ラベル 1rem で導出できる → 削除
- 「内容より 2px 高い枠」は `height` 固定でなく `padding-bottom: 2px` で作る

`px ÷ 16` を手で計算して書かない（`13px → 0.8125rem` のような意味を失った値になる）。換算は `rem()` に任せる。
なお rem 指定でも `getComputedStyle` は用値を px で返すので、**Figma との実測照合は px 指定と同じように成立する**。

### その他

- **`!important` は使わない。** 下記のグローバル指定を打ち消したくなる場面があるが、CSS Modules の
  クラスセレクタはグローバルのタグセレクタより詳細度が高いので `!important` なしで上書きできる。
  既存コードに `!important` があっても踏襲しない。

### globals.scss のグローバル指定に注意

以下がコンポーネント内にも効くので、必要なら明示的に打ち消す:

| セレクタ | 内容 | 影響 |
|---|---|---|
| `p` | `font-size:1rem; line-height:1.875`（`mq(l)` で 1.25rem） | 小さい本文を書くと効かない |
| `ul>li` | `margin:.5rem 0; font-size:1rem`（`mq(l)` で 1.25rem） | アイコン列などで**行高が2倍近くに膨らむ**。`li { display:flex; margin:0 }` で潰す |
| `img` | `max-width:100%; display:block` | |
| `a` | 背景色 + `text-decoration:underline` | |

## アイコン

- **Font Awesome**: `<i className="fa-solid fa-xxx" aria-hidden="true" />`。
  CSS は `public/css/all.min.css`（`src/app/layout.tsx` で `<link>` 読み込み、next/font は未使用）
- Figma の FA グリフは私用領域の文字として入っている。コードポイント → class 名は**このリポジトリの
  all.min.css 自身**で引く:
  ```bash
  grep -oE '\.fa-[a-z0-9-]+(,\.fa-[a-z0-9-]+)*\{--fa:"\\f107"' public/css/all.min.css
  ```
  （実績: F304=`fa-pen` / F15D=`fa-arrow-down-a-z` / F133=`fa-calendar` / F107=`fa-angle-down` / F007=`fa-user`）
- **分野アイコン**: `/images/fields/{fieldId}.svg` を `next/image` で 20×20
- フォントは `'Noto Sans JP', 'Hiragino Kaku Gothic ProN', ...`（`src/globals.scss:57`）。
  **webfont を読み込んでおらずローカル依存**なので、`font-weight: 900` は環境により合成太字になる。
  丸文字（07NikumaruFont 等）は未導入 → Noto Sans JP Black で代替する方針。

## 再利用するコンポーネント

新規に作る前に既存を確認する。

| 用途 | パス | 備考 |
|---|---|---|
| ヘッダー | `src/components/GlobalHeader.tsx` | `"use client"`、`moderator` は optional。高さ 51px・レスポンシブ済み。Supabase を叩く `GlobalHeaderServer` もある |
| フッター / シェア | `GlobalFooter.tsx` / `ShareButtons.tsx` | |
| 分野チップ / 選択 | `FieldChips.tsx` / `FieldSelector.tsx` | |
| 数値チップ | `StatChip.tsx` | `{label, count, unit}`。数値だけ赤 |
| アバター | `Avatar.tsx` | `size` 16 / 20 |
| 分野・個人ブロック | `TeamBlock.tsx` / `UserBlock.tsx` | Figma 検証済み |

分野の判断基準テキストは `src/constants/fields.ts` の `FIELD_DETAILS[fieldId].criteria` にデータとして存在する
（文字列をコンポーネントに直書きしない）。

## ローカル確認

- dev サーバは **port 15010**（`npm run dev` = `next dev -p 15010`）。ユーザーが自分で起動していることが多い。
  `preview_start` は `{name}` でなく **`{url:"http://localhost:15010/..."}`** で繋ぐ
- 認証や DB が要るページを Figma 突き合わせしたいときは、`src/app/preview-*/` に
  prop 直挿しの隔離ルートを作る（認証不要・throwaway）
- **`sharp` が `node_modules` に入っている**ので、参照 PNG のピクセル/アルファ値を node から直接読める
  （検証手順は skill 側を参照）
