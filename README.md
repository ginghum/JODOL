# JODOL OFFICIAL

JODOLの12チーム・54人を紹介する公式キャラクターサイト。GitHub Pages用の静的サイトです。

## 更新と確認

Node.js 22以降で `npm run build`、`npm test`。`npm run serve` 後、`http://localhost:4173` で確認できます。外部パッケージは不要です。

- `src/data.json`: 公開用に書き下ろしたチーム紹介・プロフィール。
- `src/styles.css` / `src/app.js`: 見た目と検索・絞り込み・メニューの操作。
- `scripts/build.mjs`: トップ・一覧・54人の個別ページ・12チームの個別ページを生成。
- `public/`: 公開ファイル。`npm run build` で生成し、ソースと一緒にコミットします。

人物の過去、事件、秘密の能力、非公開の恋愛・血縁・身元、作者用設定資料は公開データに含めません。年齢や未指定の誕生日・声優等を創作して補完しません。紹介文中のキャッチコピーと台詞は公開紹介用の編集文です。

紹介文は来訪者に向けた公式紹介として編集します。一人称・語尾・演技の切り替え等の再現メモは本文に移さず、本人の好きなことや仲間との普段の姿が伝わる文章にします。設定の箇条書きや性格の分類タグは掲載しません。キャラクター本人の台詞は別の引用欄で扱います。

立ち絵は `ginghum/IDOL` で実際に採用しているJODOL版を参照。美沙のv2を含め、参照元コミットをデータに固定しています。配信元が一時的に失敗した場合は、同じ所有者のIDOL Pages内の対応画像へ1回だけ切り替えます。元ゲームのファイルは変更しません。

## GitHub Pages

**Settings → Pages → Build and deployment → Source: GitHub Actions** を選ぶと、同梱の `pages.yml` が `public/` を公開します。ソースがブランチの場合も初期導線を確保するため、ルートの `index.html` は `public/` へ転送します。

参考にした情報設計: 大きな立ち絵・短い紹介文・ユニット別導線を持つアイドル作品の公式サイト。第三者の文章・画像・ロゴ・コードは使用していません。

- https://shinycolors-song-for-prism.idolmaster-official.jp/idol/
- https://gakuen.idolmaster-official.jp/
