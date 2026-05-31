# Tyrano Tatie

Tyrano Tatie は、TyranoScript / TyranoBuilder 向けの立ち絵表示プラグインと、その編集を補助する VS Code 拡張をまとめたリポジトリです。

## パッケージ

| パッケージ | 説明 |
| --- | --- |
| [packages/tyrano-plugin](packages/tyrano-plugin) | TyranoScript / TyranoBuilder 向けの `[tatie]` 立ち絵表示プラグイン |
| [packages/vscode-preview](packages/vscode-preview) | `[tatie]` タグのプレビュー、補完、診断を行う VS Code 拡張 |

## ダウンロード

GitHub Releases から配布ファイルを取得できます。

- `tatie.tbp`: TyranoBuilder 用プラグイン
- `skyt-a.tatie-preview-0.1.3.vsix`: VS Code 拡張

## 開発

全体のチェック:

```sh
npm test
```

配布ファイルの生成:

```sh
npm run build
```

個別に実行する場合:

```sh
npm run build:plugin
npm run build:preview
```

## ライセンス

MIT
