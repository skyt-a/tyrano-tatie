# Tyrano Tatie

Tyrano Tatie は、TyranoScript / TyranoBuilder 向けの立ち絵表示プラグインです。

`[tatie]` タグを使うと、キャラクター名・立ち絵セット・差分・表示位置を指定するだけで、立ち絵の表示や差し替えができます。画像ごとのサイズや座標をシナリオ中に何度も書かず、`settings.js` にまとめて管理するためのプラグインです。

## 特徴

- `[tatie]` 1タグで立ち絵の表示・差し替えができる
- 差分ごとに表示サイズと `left` / `center` / `right` の座標を管理できる
- 画像だけ変わる場合、位置だけ変わる場合、画像とフレームが同時に変わる場合で自然に切り替える
- TyranoBuilder 用コンポーネントを追加できる
- Builder上で差分プレビュー、画像追加、表示位置調整ができる
- 通常の `[chara_new]` で定義したキャラクターと併用できる

## インストール

`plugin/tatie` フォルダを、Tyrano プロジェクトの以下の場所へコピーします。

```text
data/others/plugin/tatie
```

TyranoBuilder からプラグインを有効化するか、シナリオ中で次のように読み込みます。

```ks
[plugin name="tatie"]
```

## 使い方

まず、通常通り `[chara_new]` でキャラクターを定義します。その後、TyranoBuilder の「立ち絵表示・切替」コンポーネントから差分を追加するか、`data/others/plugin/tatie/settings.js` を編集して立ち絵差分を登録します。

```ks
[tatie name="Alice" appearance="default" variant="normal" position="center" mode="show" time="500" wait="true"]
[tatie name="Alice" appearance="default" variant="smile" position="center" mode="mod" time="300"]
[chara_hide name="Alice"]
```

主なパラメータ:

| パラメータ | 説明 |
| --- | --- |
| `name` | Tyrano側のキャラクター名 |
| `appearance` | 服装・時代・状態などの立ち絵セット |
| `variant` | 表情差分・ポーズ差分のキー |
| `position` | `left` / `center` / `right` |
| `mode` | `show` で表示、`mod` で現在表示中の立ち絵を差し替え |
| `time` | アニメーション時間。ミリ秒 |
| `wait` | `true` にするとアニメーション完了まで待つ |
| `reflect` | `true` にすると左右反転 |

## 設定ファイル

立ち絵差分は `data/others/plugin/tatie/settings.js` に保存されます。

```js
window.TYRANO_TATIE_SETTINGS = {
    "schemaVersion": 2,
    "defaultCharacter": "",
    "frameReference": {
        "character": "",
        "appearance": "default",
        "variant": ""
    },
    "characters": {}
};
```

TyranoBuilder 上の調整UIから編集することを想定していますが、手で編集することもできます。

## `.tbp` の作成

配布用の `.tbp` は次のコマンドで作成できます。

```sh
npm run build
```

生成先:

```text
dist/tatie.tbp
```

## 関連パッケージ

- [Tatie Preview](../vscode-preview): `[tatie]` タグのプレビュー、補完、診断を行う VS Code 拡張

## ライセンス

MIT
