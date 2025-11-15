# テストドキュメント

## テスト駆動開発（TDD）で実装された包括的なテストスイート

### テスト構造

```
src/__tests__/
├── marketConfig.test.ts      # 市場設定JSONのバリデーションテスト
├── transactionBuilding.test.ts  # トランザクション構築ロジックのテスト
├── scoringPolicy.test.ts     # スコアリングポリシーのテスト
├── config.test.ts            # 設定バリデーションのテスト
└── integration.test.ts       # 統合テスト（エンドツーエンドワークフロー）
```

### テスト実行方法

```bash
# 全テスト実行
npm run test

# 個別テスト実行
npm run test:config          # 市場設定のバリデーション
npm run test:tx              # トランザクション構築
npm run test:scoring         # スコアリングポリシー
npm run test:integration     # 統合テスト

# 全テストを順次実行
npm run test:all
```

### テストカバレッジ

#### 1. marketConfig.test.ts
- ✅ ファイルの存在確認
- ✅ JSON形式のバリデーション
- ✅ 配列構造の検証
- ✅ 必須フィールドの存在確認
- ✅ データ型の検証
- ✅ event_idの正の整数チェック
- ✅ ファイター名の空文字チェック
- ✅ ファイター名の重複チェック
- ✅ オプションフィールドの検証
- ✅ クロスファイルバリデーション（event_idの一貫性）

#### 2. transactionBuilding.test.ts
- ✅ create_marketトランザクションの構築
- ✅ resolve_marketトランザクションの構築
- ✅ score_pick_for_eventトランザクションの構築
- ✅ 引数の数と型の検証
- ✅ 関数名の正確性
- ✅ u8/u64型の正しい使用
- ✅ 複数トランザクションの連続構築

#### 3. scoringPolicy.test.ts
- ✅ (owner, market)による重複排除
- ✅ 最も古いピックの保持
- ✅ 異なる市場での分離
- ✅ 異なるオーナーでの分離
- ✅ 同じタイムスタンプの処理
- ✅ 複雑な重複排除シナリオ
- ✅ 既にスコア済みピックのスキップ
- ✅ 重複排除とスコア済みフィルタの組み合わせ
- ✅ イベントIDによるフィルタリング
- ✅ 処理順序の一貫性
- ✅ エッジケース（空リスト、古い/新しいタイムスタンプ）

#### 4. config.test.ts
- ✅ 必須環境変数の検証
- ✅ 設定ファイルの読み込み
- ✅ 無効なJSONのエラーハンドリング

#### 5. integration.test.ts
- ✅ 市場作成ワークフロー
- ✅ 市場解決ワークフロー
- ✅ スコアリングワークフロー
- ✅ 完全なワークフローシミュレーション（作成→解決→スコア）

### テストポリシー

#### スコアリングポリシー（明確に文書化）
1. **重複排除**: 同じ`(owner, market)`に複数のピックがある場合、最も古いもののみをスコア
2. **スコア済みスキップ**: `pick.scored === true`のピックはスキップ
3. **解決済み市場のみ**: 解決済み市場のピックのみをスコア
4. **イベントID一致**: 市場の`event_id`と指定されたイベントIDが一致することを確認

### テストの特徴

- **包括性**: 正常系、異常系、エッジケースをカバー
- **明確性**: 各テストが何をテストしているか明確
- **独立性**: 各テストは独立して実行可能
- **再現性**: 同じ入力で常に同じ結果
- **保守性**: テストコードが読みやすく、理解しやすい

### 実行例

```bash
$ npm run test:config

Market Configuration Validation
  markets.winner.json
    ✓ should exist and be readable
    ✓ should be valid JSON
    ✓ should be an array
    ✓ should not be empty
    ✓ each market should have required fields
    ✓ each market should have correct data types
    ✓ event_id should be a positive integer
    ✓ fighter names should not be empty
    ✓ fighter names should be different
    ✓ description should be optional string if present
  markets.crystal.json
    ✓ should exist and be readable
    ✓ should be valid JSON
    ...
```

### 継続的改善

テストはTDDアプローチで実装されており、以下の原則に従っています：

1. **Red**: まず失敗するテストを書く
2. **Green**: テストが通る最小限の実装を書く
3. **Refactor**: コードをリファクタリングして改善する

このアプローチにより、信頼性の高い、保守しやすいコードベースを構築しています。

