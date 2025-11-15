# ONE Pick'em on Sui - プロジェクト全体サマリー

## 📋 プロジェクト概要

**ONE Pick'em on Sui** は、Suiブロックチェーン上で動作する予測市場（Prediction Market）アプリケーションです。ONE Championshipのイベント（ONE 173）で、ファンが試合結果を予測し、ポイントを獲得できるシステムです。

## 🏗️ アーキテクチャ

このプロジェクトは3つの主要なレイヤーで構成されています：

1. **Move層（`sui/`）** - ブロックチェーン上のスマートコントラクト
2. **フロントエンド層（`web/`）** - React + TypeScriptのWebアプリケーション
3. **管理スクリプト層（`scripts/`）** - 管理者用のTypeScriptスクリプト

---

## 1. Move層（`sui/`）- スマートコントラクト

### 実装ファイル
- **`sources/prediction.move`** - メインのMoveモジュール（372行）

### 主要な構造体

#### コア構造体
- **`AdminCap`** - 管理者権限のキャップ
- **`Config`** - システム設定
- **`Event`** - スポーツイベント（event_idを持つ）
- **`Market`** - 予測市場（event_id, resolved, correct_answer）
- **`FanRegistry`** - ファンパスポートのレジストリ（共有オブジェクト）
- **`FanPassport`** - ファンパスポートNFT（1アドレス1パスポート）
- **`UserPick`** - ユーザーの予測（owner, market, answer, total_points, one_173_points, scored）
- **`GlobalState`** - グローバル状態（ConfigとFanRegistryを含む）

### 主要な関数

#### 初期化
- **`init()`** - モジュール初期化時に呼ばれる。GlobalState、AdminCapを作成

#### イベント・市場管理
- **`create_event()`** - 新しいイベントを作成
- **`create_market()`** - 新しい市場を作成（event_idを指定）
- **`resolve_market()`** - 市場を解決（正解を設定）

#### パスポート管理
- **`mint_passport()`** - ファンパスポートをミント（1アドレス1パスポートを強制）

#### 予測・スコアリング
- **`answer_market()`** - 市場に回答（パスポート必須、1市場1ピックを強制）
- **`score_pick_for_event()`** - ピックをスコアリング（event_id、resolved、重複スコア防止をチェック）

### 実装された不変条件（Invariants）

1. ✅ **1アドレス1パスポート**: `FanRegistry.passports`テーブルで強制
2. ✅ **パスポート必須**: `answer_market`でパスポートの所有権をチェック
3. ✅ **1市場1ピック**: `picks_by_market`テーブルで`(passport, market)`の重複を防止
4. ✅ **所有権チェック**: `answer_market`と`score_pick_for_event`で所有者を検証
5. ✅ **スコアリング制約**: `event_id`一致、`resolved == true`、`scored == false`をチェック

### テストファイル（`tests/`）

- **`init_tests.move`** - 初期化のテスト
- **`passport_tests.move`** - パスポートのテスト（1アドレス1パスポート）
- **`market_tests.move`** - 市場作成・解決のテスト
- **`pick_scoring_tests.move`** - 予測・スコアリングのテスト

---

## 2. フロントエンド層（`web/`）- Reactアプリケーション

### 実装ファイル

#### ライブラリ（`lib/`）
- **`config.ts`** - 環境変数から設定を読み込み（PACKAGE_ID, CONFIG_ID, GLOBAL_STATE_ID, NETWORK）
- **`types.ts`** - TypeScript型定義（Event, Market, FanPassport, UserPick等）
- **`suiClient.ts`** - Suiクライアントの初期化とアドレス管理
- **`queries.ts`** - オンチェーンデータ取得関数
  - `fetchConfig()`, `fetchEvent()`, `fetchMarkets()`
  - `fetchFanPassport()`, `fetchUserPicks()`
  - `computeDashboardStats()` - ダッシュボード統計の計算
- **`example_answer_market.ts`** - `answer_market`呼び出しのサンプルコード

#### ページコンポーネント（`pages/`）

##### **Dashboard.tsx** - メインダッシュボード
- Config → Event → Markets + Passport + Picks を取得
- 統計を計算：
  - `total_winner`, `total_crystal` - 市場の総数
  - `answered_winner`, `answered_crystal` - 回答済み数
  - `current_points`, `one_173_points` - 現在のポイント
- UI要素：
  - イベントサマリー（ONE 173）
  - プログレスバー（PicksとCrystal）
  - ポイント表示
  - 「Create My Fan Passport」ボタン
  - `/picks`と`/crystal`へのCTAボタン

##### **Picks.tsx** - Winner市場ページ
- Winner市場のみを表示
- 各市場をファイトカードとして表示（2つのファイター名をボタンで）
- 既に回答済みの市場は事前選択
- 「Save picks」ボタンで未回答市場のみ`answer_market`を呼び出し

##### **Crystal.tsx** - Crystal市場ページ
- Crystal市場のみを表示
- カードをクリックでモーダルを開く
- モーダルでオプションを選択して回答
- 送信で`answer_market`を呼び出し

##### **Passport.tsx** - パスポート表示ページ
- ユーザーのFanPassportを表示
- 総ポイント、ONE 173ポイント、参加イベント数
- バッジ表示（実績に基づく）
- 最近のピック履歴

#### その他
- **`App.tsx`** - React Routerの設定（/dashboard, /picks, /crystal, /passport）
- **`App.css`** - 基本的なスタイリング

---

## 3. 管理スクリプト層（`scripts/`）- 管理者ツール

### 実装ファイル

#### クライアント・設定（`client/`, `config/`）
- **`client/index.ts`** - Suiクライアント初期化、トランザクション署名・実行
- **`config/config.ts`** - 環境変数読み込み、設定ファイル読み込み

#### 初期化スクリプト（`src/init/`）
- **`runInit.ts`** - モジュール初期化、オブジェクトIDの出力
- **`createWinnerMarkets.ts`** - `config/markets.winner.json`を読み込んでWinner市場を作成
- **`createCrystalMarkets.ts`** - `config/markets.crystal.json`を読み込んでCrystal市場を作成

#### 解決・スコアリング（`src/resolve/`, `src/scoring/`）
- **`resolveMarkets.ts`** - JSONファイルから市場IDと正解インデックスを読み込み、`resolve_market`を呼び出し
- **`scorePicks.ts`** - UserPickを列挙し、スコアリングポリシーに従って`score_pick_for_event`を呼び出し
  - **スコアリングポリシー**:
    - 解決済み市場のみスコア
    - 未スコアのピックのみスコア
    - 同じ`(owner, market)`に複数ピックがある場合、最も古いもののみスコア

### テストスイート（`src/__tests__/`）- TDDで実装

- **`marketConfig.test.ts`** - 市場設定JSONのバリデーション（23テスト）
- **`transactionBuilding.test.ts`** - トランザクション構築ロジック（15テスト）
- **`scoringPolicy.test.ts`** - スコアリングポリシー（14テスト）
- **`integration.test.ts`** - 統合テスト（4テスト）
- **`config.test.ts`** - 設定バリデーション（6テスト）

**総テスト数**: 62テスト、すべて成功 ✅

### NPMスクリプト

```bash
npm run init              # モジュール初期化
npm run create:winner     # Winner市場作成
npm run create:crystal    # Crystal市場作成
npm run resolve           # 市場解決
npm run score             # ピックスコアリング
npm run test              # 全テスト実行
```

---

## 4. 設定ファイル（`config/`）

- **`markets.winner.json`** - Winner市場の定義（fighter1, fighter2）
- **`markets.crystal.json`** - Crystal市場の定義（question, options）
- **`resolve.json.example`** - 市場解決設定の例

---

## 📊 データフロー

### 1. 初期化フロー
```
Admin → runInit.ts → init() → GlobalState, AdminCap作成
```

### 2. 市場作成フロー
```
Admin → createWinnerMarkets.ts → create_market() → Market作成
Admin → createCrystalMarkets.ts → create_market() → Market作成
```

### 3. ユーザー予測フロー
```
User → Dashboard → Passport確認 → Picks/Crystalページ
User → 回答選択 → answer_market() → UserPick作成
```

### 4. 解決・スコアリングフロー
```
Admin → resolveMarkets.ts → resolve_market() → Market解決
Admin → scorePicks.ts → score_pick_for_event() → ポイント付与
```

---

## 🔑 主要な技術スタック

### Move層
- **Sui Move** - スマートコントラクト言語
- **Sui Framework** - Sui標準ライブラリ

### フロントエンド
- **React 18** - UIフレームワーク
- **TypeScript** - 型安全性
- **React Router** - ルーティング
- **@mysten/sui.js** - Sui SDK
- **Vite** - ビルドツール

### 管理スクリプト
- **TypeScript** - 型安全性
- **@mysten/sui.js** - Sui SDK
- **tsx** - TypeScript実行環境
- **Node.js組み込みテスト** - テストフレームワーク

---

## 📁 プロジェクト構造

```
one-pickem-sui/
├── sui/                    # Moveスマートコントラクト
│   ├── sources/
│   │   └── prediction.move
│   └── tests/             # Moveテスト
│
├── web/                    # Reactフロントエンド
│   ├── src/
│   │   ├── lib/           # ライブラリ（設定、クエリ、型）
│   │   └── pages/         # ページコンポーネント
│   └── package.json
│
├── scripts/                # 管理スクリプト
│   ├── src/
│   │   ├── init/          # 初期化スクリプト
│   │   ├── resolve/       # 解決スクリプト
│   │   ├── scoring/       # スコアリングスクリプト
│   │   └── __tests__/     # テストスイート
│   └── package.json
│
└── config/                 # 設定ファイル
    ├── markets.winner.json
    ├── markets.crystal.json
    └── resolve.json.example
```

---

## ✅ 実装完了項目

### Move層
- ✅ すべての構造体と関数の実装
- ✅ 不変条件の強制
- ✅ 包括的なMoveテスト（4ファイル）

### フロントエンド
- ✅ 4つの主要ページ（Dashboard, Predictions, Passport）
  - Dashboard: 統計と進捗表示
  - Predictions: Fight Picks + Crystal Ball統合ページ
  - Passport: ユーザーのパスポート表示
- ✅ データ取得と統計計算
- ✅ トランザクション呼び出しの準備

### 管理スクリプト
- ✅ 5つの管理スクリプト
- ✅ 包括的なテストスイート（62テスト、100%成功）
- ✅ TDDアプローチでの実装

---

## 🚀 次のステップ

1. **環境変数の設定** - `.env`ファイルの作成
2. **Moveモジュールのデプロイ** - テストネットへのデプロイ
3. **ウォレット統合** - Sui Wallet Adapterの統合
4. **市場メタデータ** - ファイター名、質問等のオフチェーンストレージ
5. **インデクサー統合** - UserPickの列挙用

---

## 📝 ドキュメント

- `scripts/README.md` - 管理スクリプトの使い方
- `scripts/TESTING.md` - テストドキュメント
- `scripts/TEST_RESULTS.md` - テスト結果
- `web/SETUP.md` - フロントエンドセットアップ
- `web/FRONTEND_IMPLEMENTATION.md` - フロントエンド実装詳細

---

このプロジェクトは、Suiブロックチェーン上で動作する完全な予測市場システムです。Moveスマートコントラクト、Reactフロントエンド、管理スクリプト、包括的なテストスイートがすべて実装されています。

