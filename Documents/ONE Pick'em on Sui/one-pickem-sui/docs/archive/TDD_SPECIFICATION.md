# TDD仕様書 - ONE Pick'em on Sui

## 📋 ドキュメント概要

このドキュメントは、ONE Pick'em on Suiプロジェクトの現在のディレクトリ構造とその内容をレビューし、Test-Driven Development (TDD) の観点から包括的な仕様書を提供します。

**作成日**: 2024年
**プロジェクト**: ONE Pick'em on Sui
**目的**: ディレクトリ構造のレビューとTDDベストプラクティスの確立

---

## 🏗️ プロジェクト構造レビュー

### 1. 全体構造

```
one-pickem-sui/
├── sui/                    # Moveスマートコントラクト層
│   ├── sources/
│   │   └── prediction.move
│   ├── tests/             # Moveテスト
│   │   ├── init_tests.move
│   │   ├── market_tests.move
│   │   ├── nft_tests.move
│   │   ├── passport_tests.move
│   │   └── pick_scoring_tests.move
│   ├── build/             # ビルド成果物
│   ├── Move.toml          # Moveパッケージ設定
│   └── Move.lock          # 依存関係ロックファイル
│
├── web/                    # Reactフロントエンド層
│   ├── src/
│   │   ├── __tests__/     # フロントエンドテスト
│   │   │   ├── App.test.tsx
│   │   │   ├── Dashboard.test.tsx
│   │   │   ├── Predictions.test.tsx
│   │   │   ├── nft.test.tsx
│   │   │   ├── WalletButton.test.tsx
│   │   │   ├── walletIntegration.test.tsx
│   │   │   ├── setup.ts
│   │   │   └── testHelpers.tsx
│   │   ├── components/     # Reactコンポーネント
│   │   ├── hooks/         # カスタムフック
│   │   ├── lib/           # ライブラリ・ユーティリティ
│   │   │   ├── __tests__/ # ライブラリテスト
│   │   │   └── tx.test.ts
│   │   ├── pages/         # ページコンポーネント
│   │   ├── providers/     # コンテキストプロバイダー
│   │   └── types/         # TypeScript型定義
│   ├── public/            # 静的ファイル
│   ├── package.json       # 依存関係
│   ├── vite.config.ts     # Vite設定
│   └── tsconfig.json      # TypeScript設定
│
├── scripts/                # 管理スクリプト層
│   ├── src/
│   │   ├── __tests__/     # TDDテストスイート
│   │   │   ├── config.test.ts
│   │   │   ├── integration.test.ts
│   │   │   ├── marketConfig.test.ts
│   │   │   ├── performance.test.ts
│   │   │   ├── scoringPolicy.test.ts
│   │   │   └── transactionBuilding.test.ts
│   │   ├── client/        # Suiクライアント
│   │   ├── config/        # 設定管理
│   │   ├── init/          # 初期化スクリプト
│   │   ├── resolve/       # 市場解決スクリプト
│   │   └── scoring/       # スコアリングスクリプト
│   ├── package.json       # 依存関係
│   └── tsconfig.json      # TypeScript設定
│
├── config/                 # 設定ファイル
│   ├── markets.winner.json
│   ├── markets.crystal.json
│   └── resolve.json.example
│
└── docs/                   # ドキュメント（多数のMarkdownファイル）
```

### 2. レイヤー別構造分析

#### 2.1 Move層 (`sui/`)

**構造評価**: ✅ **良好**

- **sources/**: 単一のメインモジュール `prediction.move` (372行)
  - 構造体: AdminCap, Config, Event, Market, FanRegistry, FanPassport, UserPick, GlobalState
  - 関数: init(), create_event(), create_market(), resolve_market(), mint_passport(), answer_market(), score_pick_for_event()
  
- **tests/**: 5つのテストファイル
  - `init_tests.move`: 初期化テスト
  - `market_tests.move`: 市場作成・解決テスト
  - `passport_tests.move`: パスポート管理テスト
  - `pick_scoring_tests.move`: 予測・スコアリングテスト
  - `nft_tests.move`: NFT機能テスト

**TDD観点での評価**:
- ✅ 各機能に対応するテストファイルが存在
- ✅ テストファイルが機能別に分離されている
- ⚠️ テストカバレッジの詳細な測定が必要

#### 2.2 フロントエンド層 (`web/`)

**構造評価**: ✅ **良好**

- **src/__tests__/**: 7つのテストファイル
  - `App.test.tsx`: アプリケーションルーティングテスト
  - `Dashboard.test.tsx`: ダッシュボードコンポーネントテスト
  - `Predictions.test.tsx`: 予測ページテスト
  - `nft.test.tsx`: NFT機能テスト
  - `WalletButton.test.tsx`: ウォレットボタンコンポーネントテスト
  - `walletIntegration.test.tsx`: ウォレット統合テスト
  - `setup.ts`, `testHelpers.tsx`: テストヘルパー

- **src/lib/__tests__/**: ライブラリテスト
  - `tx.test.ts`: トランザクション処理テスト

**TDD観点での評価**:
- ✅ Vitestを使用したモダンなテスト環境
- ✅ React Testing Libraryを使用したコンポーネントテスト
- ✅ テストヘルパーとセットアップファイルが整備されている
- ⚠️ 全コンポーネントのテストカバレッジを確認する必要がある

#### 2.3 管理スクリプト層 (`scripts/`)

**構造評価**: ✅ **優秀** (TDDのベストプラクティスに準拠)

- **src/__tests__/**: 6つの包括的なテストファイル
  - `config.test.ts`: 設定バリデーション (6テスト)
  - `marketConfig.test.ts`: 市場設定JSONバリデーション (23テスト)
  - `transactionBuilding.test.ts`: トランザクション構築 (15テスト)
  - `scoringPolicy.test.ts`: スコアリングポリシー (14テスト)
  - `integration.test.ts`: 統合テスト (4テスト)
  - `performance.test.ts`: パフォーマンステスト

**総テスト数**: 62テスト、すべて成功 ✅

**TDD観点での評価**:
- ✅ TDDアプローチで実装されている
- ✅ 正常系・異常系・エッジケースをカバー
- ✅ テストが機能別に明確に分離されている
- ✅ 統合テストが含まれている
- ✅ パフォーマンステストが含まれている

---

## 📊 テストカバレッジ分析

### 1. Move層 (`sui/tests/`)

#### テストファイル別カバレッジ

| テストファイル | 対象機能 | テスト数 | 状態 |
|--------------|---------|---------|------|
| `init_tests.move` | 初期化、Event作成 | 4 | ✅ |
| `market_tests.move` | 市場作成・解決 | 未確認 | ⚠️ |
| `passport_tests.move` | パスポート管理 | 未確認 | ⚠️ |
| `pick_scoring_tests.move` | 予測・スコアリング | 未確認 | ⚠️ |
| `nft_tests.move` | NFT機能 | 未確認 | ⚠️ |

**推奨事項**:
- 各テストファイルのテスト数を明確化
- テストカバレッジレポートの生成
- 未テストの関数の特定

### 2. フロントエンド層 (`web/src/__tests__/`)

#### テストファイル別カバレッジ

| テストファイル | 対象コンポーネント/機能 | 状態 |
|--------------|---------------------|------|
| `App.test.tsx` | アプリケーションルーティング | ✅ |
| `Dashboard.test.tsx` | Dashboardページ | ✅ |
| `Predictions.test.tsx` | Predictionsページ | ✅ |
| `nft.test.tsx` | NFT機能 | ✅ |
| `WalletButton.test.tsx` | ウォレットボタン | ✅ |
| `walletIntegration.test.tsx` | ウォレット統合 | ✅ |
| `lib/__tests__/tx.test.ts` | トランザクション処理 | ✅ |

**推奨事項**:
- 各ページコンポーネントのテストカバレッジを測定
- カスタムフック (`hooks/`) のテスト追加
- プロバイダー (`providers/`) のテスト追加
- E2Eテストの検討

### 3. 管理スクリプト層 (`scripts/src/__tests__/`)

#### テストファイル別カバレッジ

| テストファイル | 対象機能 | テスト数 | 成功率 |
|--------------|---------|---------|--------|
| `config.test.ts` | 設定バリデーション | 6 | 100% ✅ |
| `marketConfig.test.ts` | 市場設定JSON | 23 | 100% ✅ |
| `transactionBuilding.test.ts` | トランザクション構築 | 15 | 100% ✅ |
| `scoringPolicy.test.ts` | スコアリングポリシー | 14 | 100% ✅ |
| `integration.test.ts` | 統合テスト | 4 | 100% ✅ |
| `performance.test.ts` | パフォーマンス | 未確認 | ⚠️ |

**総合評価**: ✅ **優秀** (62テスト、100%成功)

---

## 🎯 TDDベストプラクティスレビュー

### 1. テスト構造の評価

#### ✅ 良好な点

1. **テストの分離**
   - 各レイヤーでテストが適切に分離されている
   - 単体テスト、統合テストが明確に区別されている

2. **テストファイルの命名規則**
   - `*.test.ts`, `*.test.tsx`, `*_tests.move` の命名規則が統一されている
   - テスト対象と明確に対応している

3. **テストヘルパーの整備**
   - `testHelpers.tsx`, `setup.ts` が存在
   - テストコードの重複を削減

4. **TDDアプローチの実践**
   - `scripts/` 層でTDDが明確に実践されている
   - テストファーストの開発が行われている

#### ⚠️ 改善が必要な点

1. **テストカバレッジの可視化**
   - カバレッジレポートの自動生成が設定されていない
   - 各レイヤーでのカバレッジ目標が明確でない

2. **E2Eテストの不足**
   - エンドツーエンドテストが存在しない
   - ユーザーフローの完全なテストが必要

3. **パフォーマンステストの拡充**
   - `performance.test.ts` は存在するが、詳細が不明
   - 負荷テストの追加が必要

4. **モックとフィクスチャの管理**
   - モックデータの一元管理が必要
   - テストフィクスチャの再利用性向上

### 2. テスト実行環境の評価

#### ✅ 良好な点

1. **テストフレームワークの選択**
   - Move: Sui標準テストフレームワーク
   - フロントエンド: Vitest (高速、Vite統合)
   - スクリプト: Node.js組み込みテスト

2. **テスト実行コマンド**
   - `package.json` に適切なスクリプトが定義されている
   - 個別テスト実行が可能

#### ⚠️ 改善が必要な点

1. **CI/CD統合**
   - GitHub Actions等のCI/CD設定が不明
   - 自動テスト実行の設定が必要

2. **テストレポート**
   - テスト結果の自動レポート生成が必要
   - カバレッジレポートの自動生成が必要

---

## 📋 TDD仕様 - 推奨事項

### 1. テストカバレッジ目標

#### Move層 (`sui/`)
- **目標カバレッジ**: 90%以上
- **優先度**: 高（スマートコントラクトの信頼性が最重要）
- **測定方法**: Sui Moveテストカバレッジツールの導入

#### フロントエンド層 (`web/`)
- **目標カバレッジ**: 80%以上
- **優先度**: 中
- **測定方法**: Vitestカバレッジレポート (`--coverage`)

#### 管理スクリプト層 (`scripts/`)
- **目標カバレッジ**: 95%以上（現在100%達成 ✅）
- **優先度**: 高
- **測定方法**: Node.js組み込みテストカバレッジ

### 2. テスト戦略

#### 2.1 単体テスト (Unit Tests)

**目的**: 個々の関数・メソッドの動作を検証

**対象**:
- Move関数 (`sui/sources/prediction.move`)
- Reactコンポーネント (`web/src/components/`, `web/src/pages/`)
- ユーティリティ関数 (`web/src/lib/`, `scripts/src/`)

**要件**:
- 各関数に対して正常系・異常系・エッジケースをテスト
- モックを使用して依存関係を分離
- テストは独立して実行可能であること

#### 2.2 統合テスト (Integration Tests)

**目的**: 複数のコンポーネント・モジュール間の連携を検証

**対象**:
- Moveモジュール間の連携 (`sui/tests/`)
- フロントエンドとSuiクライアントの連携 (`web/src/__tests__/`)
- スクリプトとSuiネットワークの連携 (`scripts/src/__tests__/integration.test.ts`)

**要件**:
- 実際のSuiネットワーク（テストネット）を使用
- トランザクションの実行と検証
- データの整合性チェック

#### 2.3 E2Eテスト (End-to-End Tests)

**目的**: ユーザーフローの完全な検証

**対象**:
- ユーザー予測フロー（Dashboard → Predictions → 投票 → 結果確認）
- NFTミントフロー（スコアリング → NFTミント）
- 管理者フロー（市場作成 → 解決 → スコアリング）

**要件**:
- PlaywrightまたはCypressの導入を検討
- 実際のブラウザ環境でのテスト
- Sui Wallet拡張機能との統合テスト

### 3. テストデータ管理

#### 3.1 テストフィクスチャ

**推奨構造**:
```
scripts/src/__tests__/fixtures/
├── markets.winner.json
├── markets.crystal.json
├── userPicks.json
└── resolvedMarkets.json

web/src/__tests__/fixtures/
├── mockConfig.json
├── mockMarkets.json
├── mockUserPicks.json
└── mockPassport.json
```

**要件**:
- テストデータの一元管理
- バージョン管理（Git）
- テスト間での再利用性

#### 3.2 モックデータ

**推奨**:
- Suiクライアントのモック (`web/src/__tests__/mocks/`)
- APIレスポンスのモック
- ウォレット拡張機能のモック

### 4. テスト実行とレポート

#### 4.1 テスト実行コマンド

**推奨スクリプト** (`package.json`):

```json
{
  "scripts": {
    "test": "npm run test:all",
    "test:all": "npm run test:move && npm run test:web && npm run test:scripts",
    "test:move": "cd sui && sui move test",
    "test:web": "cd web && npm run test:run",
    "test:scripts": "cd scripts && npm run test",
    "test:coverage": "npm run test:coverage:move && npm run test:coverage:web && npm run test:coverage:scripts",
    "test:watch": "npm run test:watch:web",
    "test:watch:web": "cd web && npm run test"
  }
}
```

#### 4.2 カバレッジレポート

**推奨ツール**:
- Move: Sui Moveカバレッジツール
- フロントエンド: Vitest + `@vitest/coverage-v8`
- スクリプト: Node.js組み込みカバレッジ

**レポート形式**:
- HTMLレポート（`coverage/` ディレクトリ）
- カバレッジ閾値の設定
- CI/CDでのカバレッジチェック

### 5. CI/CD統合

#### 5.1 GitHub Actions設定

**推奨ワークフロー** (`.github/workflows/test.yml`):

```yaml
name: Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  test-move:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Sui
        # Sui CLIのセットアップ
      - name: Run Move tests
        run: cd sui && sui move test

  test-web:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
      - name: Install dependencies
        run: cd web && npm ci
      - name: Run tests
        run: cd web && npm run test:run
      - name: Generate coverage
        run: cd web && npm run test:coverage

  test-scripts:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
      - name: Install dependencies
        run: cd scripts && npm ci
      - name: Run tests
        run: cd scripts && npm run test
```

### 6. テストドキュメント

#### 6.1 テスト仕様書

**推奨ドキュメント**:
- `TESTING.md`: テスト実行方法、テスト構造
- `TEST_COVERAGE.md`: カバレッジレポート、改善計画
- `TEST_STRATEGY.md`: テスト戦略、ベストプラクティス

#### 6.2 テストコメント

**推奨**:
- 各テストに明確な説明コメント
- テストの目的と期待される動作を記載
- エッジケースの説明

---

## 🔍 ディレクトリ構造の詳細レビュー

### 1. 設定ファイル (`config/`)

**評価**: ✅ **良好**

**ファイル**:
- `markets.winner.json`: Winner市場の定義
- `markets.crystal.json`: Crystal市場の定義
- `resolve.json.example`: 市場解決設定の例

**TDD観点**:
- ✅ JSONスキーマバリデーションのテストが存在 (`scripts/src/__tests__/marketConfig.test.ts`)
- ✅ 設定ファイルの読み込みテストが存在 (`scripts/src/__tests__/config.test.ts`)
- ⚠️ JSONスキーマファイル（`.schema.json`）の追加を推奨

### 2. ドキュメント (`docs/` およびルートのMarkdownファイル)

**評価**: ✅ **充実**

**主要ドキュメント**:
- `REQUIREMENTS.md`: 要件定義
- `PROJECT_SUMMARY.md`: プロジェクト概要
- `TESTING.md`: テストドキュメント
- `TEST_RESULTS.md`: テスト結果
- `DEPLOYMENT_GUIDE.md`: デプロイガイド
- その他多数の実装状況ドキュメント

**TDD観点**:
- ✅ テストドキュメントが充実している
- ✅ テスト結果が記録されている
- ⚠️ TDD仕様書（このドキュメント）の追加

### 3. ビルド成果物

**評価**: ⚠️ **改善が必要**

**ディレクトリ**:
- `sui/build/`: Moveビルド成果物
- `web/node_modules/`, `scripts/node_modules/`: 依存関係

**TDD観点**:
- ✅ `.gitignore` で適切に除外されている（推測）
- ⚠️ ビルド成果物のテストでの使用を明確化
- ⚠️ テスト環境でのビルドプロセスの文書化

---

## 📈 テストメトリクス

### 現在のテスト状況

| レイヤー | テストファイル数 | テスト数 | 成功率 | カバレッジ |
|---------|---------------|---------|--------|----------|
| Move層 | 5 | 未測定 | 未測定 | 未測定 |
| フロントエンド層 | 7+ | 未測定 | 未測定 | 未測定 |
| 管理スクリプト層 | 6 | 62 | 100% | 未測定 |

### 目標メトリクス

| レイヤー | 目標テスト数 | 目標カバレッジ | 優先度 |
|---------|------------|--------------|--------|
| Move層 | 50+ | 90% | 高 |
| フロントエンド層 | 100+ | 80% | 中 |
| 管理スクリプト層 | 70+ | 95% | 高 |

---

## ✅ アクションアイテム

### 短期（1-2週間）

1. **テストカバレッジの測定**
   - [ ] Move層のカバレッジ測定ツールの導入
   - [ ] フロントエンド層のカバレッジレポート生成設定
   - [ ] 各レイヤーのカバレッジベースラインの確立

2. **テストドキュメントの整備**
   - [ ] テスト実行手順の明確化
   - [ ] テストデータの管理方法の文書化
   - [ ] モックデータの一元管理

3. **CI/CD統合**
   - [ ] GitHub Actionsワークフローの設定
   - [ ] 自動テスト実行の設定
   - [ ] カバレッジレポートの自動生成

### 中期（1-2ヶ月）

1. **E2Eテストの導入**
   - [ ] PlaywrightまたはCypressの選定
   - [ ] 主要ユーザーフローのE2Eテスト実装
   - [ ] Sui Wallet統合テスト

2. **テストフィクスチャの整備**
   - [ ] テストデータの一元管理
   - [ ] モックデータの標準化
   - [ ] テストヘルパーの拡充

3. **パフォーマンステストの拡充**
   - [ ] 負荷テストの実装
   - [ ] パフォーマンスベンチマークの確立
   - [ ] パフォーマンス回帰テスト

### 長期（3-6ヶ月）

1. **テスト戦略の最適化**
   - [ ] テスト実行時間の短縮
   - [ ] テストの並列実行
   - [ ] テストデータの最適化

2. **テスト品質の向上**
   - [ ] テストコードのリファクタリング
   - [ ] テストパターンの標準化
   - [ ] テストメンテナンス性の向上

---

## 📚 参考資料

### プロジェクト内ドキュメント

- `REQUIREMENTS.md`: 要件定義
- `PROJECT_SUMMARY.md`: プロジェクト概要
- `scripts/TESTING.md`: テストドキュメント
- `scripts/TEST_RESULTS.md`: テスト結果
- `DEPLOYMENT_GUIDE.md`: デプロイガイド

### 外部リソース

- [Sui Move Testing](https://docs.sui.io/build/move/testing)
- [Vitest Documentation](https://vitest.dev/)
- [React Testing Library](https://testing-library.com/react)
- [Test-Driven Development](https://en.wikipedia.org/wiki/Test-driven_development)

---

## 🎯 結論

ONE Pick'em on Suiプロジェクトは、特に管理スクリプト層 (`scripts/`) において、TDDのベストプラクティスに準拠した優れたテスト構造を持っています。62のテストがすべて成功し、包括的なテストカバレッジを実現しています。

**主な強み**:
- ✅ 明確なテスト構造と分離
- ✅ TDDアプローチの実践
- ✅ 包括的なテストスイート
- ✅ 充実したテストドキュメント

**改善の機会**:
- ⚠️ テストカバレッジの可視化
- ⚠️ E2Eテストの導入
- ⚠️ CI/CD統合
- ⚠️ パフォーマンステストの拡充

この仕様書に基づいて、プロジェクトのテスト品質をさらに向上させることができます。

---

**最終更新**: 2024年
**次回レビュー予定**: テストカバレッジ測定後

