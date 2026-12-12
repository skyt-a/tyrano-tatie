# Tatie Preview

Tatie Preview は、TyranoScript / TyranoBuilder プロジェクト内の `[tatie]` タグを VS Code から確認しやすくするための拡張機能です。

`data/others/plugin/tatie/settings.js` を読み込み、キャラクター・立ち絵セット・差分・表示位置に応じた画像プレビュー、補完、診断を提供します。

## インストール

GitHub Releases から `.vsix` をダウンロードし、VS Code の Extensions ビューで `Install from VSIX...` を選んでインストールしてください。

ローカルで `.vsix` を作成する場合:

```sh
npm run package
```

生成先:

```text
dist/skyt-a.tatie-preview-0.1.4.vsix
```

## 主な機能

- `.ks` ファイル内の `[tatie ...]` タグにホバーして立ち絵画像を確認
- CodeLens から該当タグのプレビューを表示
- `name` / `appearance` / `variant` の補完
- 存在しないキャラクター、立ち絵セット、差分指定の診断
- プレビュー画面から `[tatie ...]` タグをコピー、または現在のカーソル位置へ挿入
- `.ks` の現在行から Tyrano / NW.js プレビューを起動

## 使い方

Tatie を導入した Tyrano プロジェクトを VS Code で開くと有効になります。

対象の設定ファイル:

```text
data/others/plugin/tatie/settings.js
```

対象タグ:

```ks
[tatie name="Alice" appearance="default" variant="normal" position="center"]
```

## 現在行からゲームを起動する

`.ks` ファイルで開始したい行にカーソルを置き、コマンドパレットから `Tatie: Launch Tyrano Preview From Current Line` を実行します。立ち絵のプレビューだけなら、この操作は不要です。

- 0.1.4 以降は、OS の一時フォルダに作品をコピーし、コピー側の `first.ks` から起動します。現在行以降は未保存の編集内容も使います。他のファイルは保存済みの内容を使います。
- プレビュー中に原本を編集しても、終了時に上書きしません。変更をプレビューに反映するには、プレビューを閉じてもう一度起動してください。
- 標準の NW.js 起動では専用のユーザーデータ領域を使います。コピー内の `data/system/Config.tjs` では、プレビューごとに別のプロジェクト ID を指定し、セーブ先を WebStorage にします。プレビューのセーブは終了時に破棄します。
- 作品の大きさによってはコピーに時間と空き容量が必要です。準備中はキャンセルできます。作品の外を指すシンボリックリンクがある場合は、作品内に素材を配置してから起動してください。
- 起動コマンドには一時コピーを作業ディレクトリとして渡します。独自のコマンドは相対パスを使い、プレビューの終了まで動作するものを指定してください。ゲームやプラグインが絶対パスで指定した外部ファイルまで隔離する機能はありません。

## 旧版のバックアップから復元する

0.1.3 以前でプレビューが中断され、`tmp/tatie-preview/first.ks.bak` が残っている場合は、`Tatie: Restore Tyrano Preview Entry` を実行してください。

- `first.ks` が旧版の生成直後の状態なら、`Compare` で比較するか、`Restore in Editor` でバックアップの内容をエディタに反映できます。復元は VS Code の「元に戻す」で取り消せます。
- 編集されている場合は差分を表示します。必要な変更を選んで取り込んでください。ファイルがない場合はバックアップを新しいエディタで開くので、`data/scenario/first.ks` として保存してください。

バックアップは自動で削除しません。

## 設定

| 設定 | 説明 |
| --- | --- |
| `tatiePreview.settingsPath` | `settings.js` の場所 |
| `tatiePreview.imageRoot` | `storage` の基準になる画像フォルダ |
| `tatiePreview.enableCodeLens` | `.ks` 上のプレビュー CodeLens 表示 |
| `tatiePreview.enableCompletion` | `.ks` 上の補完候補表示 |
| `tatiePreview.enableDiagnostics` | `.ks` 上の診断表示 |
| `tatiePreview.previewCommand` | プレビュー起動コマンド。標準は `npx` |
| `tatiePreview.previewArgs` | プレビュー起動引数。標準は `["nw", "."]` |

## 関連パッケージ

- [Tyrano Tatie](../tyrano-plugin): TyranoScript / TyranoBuilder 向けの立ち絵表示プラグイン本体

## ライセンス

MIT
