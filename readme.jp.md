# Electron 42 + OBS Studio Node 0.26 ストリーミング Demo

このプロジェクトは **Electron 42** と **OBS Studio Node 0.26** を使用した、Windows 向け配信検証アプリです。OBS ベースの画面録画、仮想カメラ出力の動作確認を目的としています。

## 仮想カメラのデバイス名

配信ツールまたは会議アプリでは、次のカメラデバイスを選択してください。

```text
Streamlabs OBS Virtual Webcam
```

## 主な機能

- 画面録画: Windows デスクトップをキャプチャし、OBS シーンとして出力します。
- OBS 仮想カメラ: 現在の OBS 出力をシステムカメラとして公開し、配信ツール、会議アプリ、その他のクライアントから利用できるようにします。
- 多言語対応UI: 英語、日本語、中国語のデモページを提供します。

## バージョン
- Electron: `42.5.0`
- OBS Studio Node: `0.26` (0.26.29b10)
- ビルドツール: `electron-builder`
- Windows インストーラー: `NSIS`

### OBS Node と libobs のバージョン対応表
- `obs-studio-node 0.22.15 -> LibOBSVersion 27.6.x`
- `obs-studio-node 0.23.x -> LibOBSVersion 27.6.x / 28.2.x`
- `obs-studio-node 0.24.x -> LibOBSVersion 29.1.x`
- `obs-studio-node 0.25.x -> LibOBSVersion 30.2.x`
- `obs-studio-node 0.26.x -> LibOBSVersion 31.1.2sl*`


## プロジェクト構成

```text
main.js           Electron メインプロセス。OBS の初期化、シーン作成、仮想カメラ制御を担当します。
preload.js        IPC API を安全にレンダラープロセスへ公開します。
renderer.js       3 つの言語 demo ページで共有する UI ロジックです。
index.html        言語選択用の入口ページです。
html/en.html      英語 demo ページです。
html/cn.html      中国語 demo ページです。
html/jp.html      日本語 demo ページです。
html/styles.css   3 つの demo ページで共有するスタイルです。
vendor/           OBS Studio Node 0.26 ランタイムです。
```

## インストールと実行

```powershell
npm install
npm run check
npm start
```

## パッケージ作成

```powershell
npm run package
```

このプロジェクトは `electron-builder` と `NSIS` を使用してパッケージングします。生成物は `dist/` ディレクトリに出力されます。

## 注意事項

- `vendor/obs-studio-node` には OBS Studio Node 0.26 の完全な Windows ランタイムが必要です。
- OBS のネイティブ依存ファイルは `app.asar` 内から直接実行できないため、パッケージ設定で `asarUnpack` を使用しています。
- このプロジェクトは OBS 方式の Electron 42 互換検証版です。OBS を使わないネイティブ DirectShow 実装は `electron-native-virtual-camera-streaming-demo` と `electron-native-virtual-camera-streaming-production` にあります。

## ライセンス

このプロジェクトは MIT License のもとで公開されています。ライセンス条件に従って、自由に使用、コピー、変更、配布、再許諾できます。

## コードについて

本プロジェクトは、CodexとGoogle Antigravityの共同開発により完成しました。
