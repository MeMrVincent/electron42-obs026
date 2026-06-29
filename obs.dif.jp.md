# Electron-OBS プロジェクト実装差異比較 (0.22.15 vs 0.26)

本ドキュメントは、2つのプロジェクト間で OBS Studio Node を組み込む際のデザインパターンやコード実装における主な違いを解説します。

## 主要パラメータの比較

| 項目 | `electron30-obs02215` | `electron42-obs026` |
| :--- | :--- | :--- |
| **Electron バージョン** | `30.5.1` (対応 Chromium 124) | `42.5.0` (対応 Chromium 134) |
| **OBS Node バージョン** | `0.22.15` (LibOBS 27.6.x) | `0.26` (0.26.29b10, LibOBS 31.1.2sl*) |
| **プレビュー表示原理** | **OBS ネイティブ HWND マウント** (Native Display) | **Chromium WebRTC 画面キャプチャ** (`getDisplayMedia`) |
| **モジュールの名前空間** | `obs-studio-node` | `@streamlabs/obs-studio-node` |
| **WGC 无効化スイッチ** | 無効化なし (デフォルト) | 完全に無効化 (DXGI Desktop Duplication へのフォールバックを強制) |
| **メインプロセスの例外補足**| 捕捉なし (サイレントクラッシュの可能性) | グローバルに捕捉し、詳細なスタックトレースを出力 |
| **DevTools デバッグ** | デフォルトの動作に依存 | グローバルショートカット `Ctrl+Shift+I` を登録 |

## 主な相違点

### 1. プレビュー表示のアーキ架构
- **Electron 30 (OBS 0.22.15)**：OBS のグラフィックスエンジンを直接呼び出し、ビデオレンダリング用キャンバスを Electron のウィンドウハンドル (`HWND`) に紐づけて特定領域に描画します。フロントエンドで `ResizeObserver` を使って DOM 座標を監視し、IPC を経由して頻繁にメインプロセスに同期する必要があります。
- **Electron 42 (OBS 0.26)**：OBS はバックグラウンドで静かに動作して仮想カメラを出力し、フロントエンドのプレビュー表示は OBS から完全に切り離され、Chromium の WebRTC パイプライン経由で画面をキャプチャし `<video>` タグで再生します。メインプロセスでは `setDisplayMediaRequestHandler` を設定して、許可ダイアログを出さずに自動で画面ソースを返します。

### 2. キャプチャモードと WGC の互換性処理
- **Electron 42**：管理者モード (特権プロセス) で起動された際、Windows 組み込みの WGC (Windows Graphics Capture) キャプチャがセキュリティサンドボックスのために `E_ACCESSDENIED` を返して黒画面になるのを防ぐため、メインプロセスで WGC キャプチャを無効にし、DXGI Desktop Duplication モードへのフォールバックを強制します。
- **Electron 30**：WGC に対する制限は行っていません。

### 3. ライフサイクル管理とデッドロック防止
- **Electron 30**：OBS Node 0.22.15 ではアプリ終了時や録画停止時に `OBS_service_stopVirtualCam` を同期的に呼び出すと、スレッドがハングアップしてデッドロックする確率が極めて高いため、停止時は直接 IPC を切断し (`NodeObs.IPC.disconnect()`)、リソースの回収を OS に任せます。
- **Electron 42**：OBS 0.26 ではマルチスレッドの安全性が修正されました。`stop` 時には、コード内で `OBS_service_stopVirtualCam` を明示的に呼び出して正常終了処理を実行します。

### 4. 依存モジュールの読み込みとパッケージ内配置
- **Electron 30**：`"obs-studio-node"` を使用し、パッケージ展開後の `node_modules` フォルダ以下にワークディレクトリを設定します。
- **Electron 42**：Streamlabs が管理する `@streamlabs/obs-studio-node` を使用し、ローカルフォールバックでのロードを設定しています。ワークディレクトリは ASAR の制限を避けるため外部の `vendor/obs-studio-node` フォルダ直下に指定します。

### 5. デバッグ機能と堅牢性
- **Electron 42**：メインプロセスに `uncaughtException` と `unhandledRejection` の例外ハンドラを設定し、エラー時のサイレントクラッシュを防ぎます。また、`CommandOrControl+Shift+I` ショートカットを登録し、Chromium 開発者ツールをいつでも呼び出せるようにしています。
- **Electron 30**：これらの処理は追加されていません。
