# Tyrano Tatie

Tyrano Tatie は、TyranoScript / TyranoBuilder 向けの立ち絵表示プラグインと、その編集を補助する VS Code 拡張をまとめたリポジトリです。

## パッケージ

| パッケージ | 説明 |
| --- | --- |
| [packages/tyrano-plugin](packages/tyrano-plugin) | TyranoScript / TyranoBuilder 向けの `[tatie]` 立ち絵表示プラグイン |
| [packages/vscode-preview](packages/vscode-preview) | `[tatie]` タグのプレビュー、補完、診断を行う VS Code 拡張 |

VS Code 拡張 0.1.4 から、現在行からのゲーム起動には作品の一時コピーを使います。旧版のバックアップが残っている場合は[復元手順](packages/vscode-preview/README.md#旧版のバックアップから復元する)を参照してください。

## ダウンロード

公開済みの版は [GitHub Releases](https://github.com/skyt-a/tyrano-tatie/releases) から取得できます。このリポジトリでビルドすると、次のファイルが生成されます。

- `tatie.tbp`: TyranoBuilder 用プラグイン
- `skyt-a.tatie-preview-0.1.4.vsix`: VS Code 拡張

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
