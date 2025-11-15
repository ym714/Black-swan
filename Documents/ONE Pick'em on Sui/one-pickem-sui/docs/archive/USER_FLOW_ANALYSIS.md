# ユーザーフロー分析と実装状況

## 📋 ユーザー操作フロー

### フロー1: Dashboardを見る
**ステータス**: ✅ **実装完了**

**実装内容**:
- `web/src/pages/Dashboard.tsx` に実装済み
- イベント情報、統計、ポイント表示
- "Go to Predictions"ボタンあり

**確認ポイント**:
- ✅ イベント情報の表示
- ✅ Winner Picks / Crystal Picks の統計
- ✅ 進捗バー表示
- ✅ ポイント表示
- ✅ 結果サマリー（正解率など）

---

### フロー2: Dashboard上のPicks & Crystalのリンクを押す
**ステータス**: ✅ **実装完了**

**実装内容**:
- Dashboardに "Go to Predictions" ボタンあり
- `/predictions` ルートに遷移
- `web/src/pages/Predictions.tsx` が表示される

**確認ポイント**:
- ✅ ボタンが存在: `navigate('/predictions')`
- ✅ ルーティング設定済み
- ✅ Predictionsページが表示される

**コード箇所**:
```typescript
// web/src/pages/Dashboard.tsx:221-223
<button onClick={() => navigate('/predictions')} className="btn-primary">
  Go to Predictions
</button>
```

---

### フロー3: PickとCrystalの投票を済ます（署名）
**ステータス**: ⚠️ **部分実装（要改善）**

**実装内容**:
- ✅ Predictionsページで投票UI実装済み
- ✅ Fight Picks（kind=1）とCrystal Ball（kind=2）の両方に対応
- ✅ トランザクション構築ロジック実装済み
- ✅ ウォレット統合準備済み（モック）

**問題点**:
- ⚠️ 現在はモックウォレット（実際の署名不可）
- ⚠️ 実際のウォレット接続が必要

**確認ポイント**:
- ✅ 投票UI表示
- ✅ 選択機能
- ✅ トランザクション構築
- ⚠️ 実際の署名（要ウォレット統合）

**コード箇所**:
```typescript
// web/src/pages/Predictions.tsx:146-243
// savePredictions関数でトランザクション構築
// ウォレット接続チェック: connected, walletSignFn
```

**必要な作業**:
1. 実際のウォレット統合（@mysten/dapp-kit等）
2. 署名フローの動作確認

---

### フロー4: 投票の結果がわかるごとに、Picks & Crystalのページでは結果が、dashboardでは全体のチャートが動く
**ステータス**: ✅ **実装完了**

**実装内容**:

#### A. Predictionsページの結果表示
- ✅ 市場解決後の正解/不正解表示
- ✅ Fight Picksに結果バッジ（✅/❌）
- ✅ Crystal Ballに結果バッジ
- ✅ 正解時: "✅ Correct! +1 point"
- ✅ 不正解時: "❌ Incorrect" + 正解表示

**コード箇所**:
```typescript
// web/src/pages/Predictions.tsx:291-306 (Fight Picks)
// web/src/pages/Predictions.tsx:337-375 (Crystal Ball)
{isResolved && existingAnswer !== undefined && (
  <div className={`result-badge ${isCorrect ? 'correct' : 'incorrect'}`}>
    {isCorrect ? '✅ Correct! +1 point' : '❌ Incorrect'}
  </div>
)}
```

#### B. Dashboardの全体チャート
- ✅ 解決済み市場数の表示
- ✅ 正解数の表示
- ✅ 正解率（accuracy）の表示
- ✅ 進捗バーの更新
- ✅ 30秒ごとの自動更新（ポーリング）

**コード箇所**:
```typescript
// web/src/pages/Dashboard.tsx:153-192
// 結果サマリー表示
{stats.resolved_winner > 0 && (
  <p className="result-summary">
    {stats.correct_winner} / {stats.resolved_winner} correct
    ({Math.round((stats.correct_winner / stats.resolved_winner) * 100)}% accuracy)
  </p>
)}
```

#### C. リアルタイム更新
- ✅ Dashboard: 30秒ごとにポーリング
- ✅ Predictions: 30秒ごとにポーリング
- ✅ データ自動リロード

**コード箇所**:
```typescript
// web/src/pages/Dashboard.tsx:38-46
// web/src/pages/Predictions.tsx:32-40
useEffect(() => {
  loadData();
  const interval = setInterval(() => {
    loadData();
  }, 30000);
  return () => clearInterval(interval);
}, []);
```

**確認ポイント**:
- ✅ 結果表示機能
- ✅ リアルタイム更新
- ✅ Dashboard統計更新
- ✅ Predictionsページ結果表示

---

### フロー5: 全てのマーケットが閉じると、獲得したポイントに応じたNFTを獲得することができる
**ステータス**: ❌ **未実装**

**現状**:
- NFT機能は完全に未実装
- MoveモジュールにNFT構造体なし
- ミント関数なし
- フロントエンドUIなし

**必要な実装**:

#### A. Moveモジュール拡張
1. NFT構造体の定義
2. ポイントに応じたティア判定ロジック
3. ミント関数の実装
4. 全市場解決チェック

#### B. フロントエンドUI
1. 全市場解決チェック機能
2. NFT獲得ボタン/モーダル
3. ミントトランザクション実行
4. NFT表示機能

**推定実装時間**: 4-8時間

---

## 📊 実装状況サマリー

| フロー | ステータス | 完成度 | 備考 |
|---|---|---|---|
| 1. Dashboard見る | ✅ 完了 | 100% | 実装済み |
| 2. Predictionsへ遷移 | ✅ 完了 | 100% | ボタンあり |
| 3. 投票（署名） | ⚠️ 部分 | 80% | ウォレット統合必要 |
| 4. 結果表示・更新 | ✅ 完了 | 100% | 実装済み |
| 5. NFT獲得 | ❌ 未実装 | 0% | 完全未実装 |

**全体完成度**: 76% (4/5フロー実装済み)

---

## 🎯 実行可能性チェック

### ✅ 実行可能なフロー
1. ✅ Dashboard表示
2. ✅ Predictionsページ遷移
3. ✅ 投票UI操作（選択まで）
4. ✅ 結果表示（データがある場合）
5. ✅ Dashboard統計更新

### ⚠️ 部分実行可能なフロー
3. ⚠️ 投票送信（モックウォレットのみ、実際の署名不可）

### ❌ 実行不可能なフロー
5. ❌ NFT獲得（未実装）

---

## 🚀 Next Steps（次のステップ）

### Priority 1: 実際のウォレット統合（フロー3を完成）
**所要時間**: 1-2時間

**作業内容**:
1. `@mysten/dapp-kit`をインストール
2. `walletContext.tsx`を実際のウォレットに接続
3. 署名フローの動作確認
4. エラーハンドリングの改善

**実装ファイル**:
- `web/src/lib/walletContext.tsx` (更新)
- `web/src/main.tsx` (更新)

**完了後**:
- ✅ フロー3が完全に動作
- ✅ 実際の投票送信が可能

---

### Priority 2: NFT機能の実装（フロー5）
**所要時間**: 4-8時間

#### Step 2.1: Moveモジュール拡張（2-3時間）
**ファイル**: `sui/sources/prediction.move`

**実装内容**:
```move
// NFT構造体
public struct AchievementNFT has key, store {
    id: UID,
    owner: address,
    tier: u8,  // 1-5 (ポイントに応じたティア)
    total_points: u64,
    event_id: u64,
    minted_at: u64,
}

// ティア判定関数
fun determine_tier(points: u64): u8 {
    if (points >= 100) return 5;  // 最高ティア
    if (points >= 75) return 4;
    if (points >= 50) return 3;
    if (points >= 25) return 2;
    return 1;  // 最低ティア
}

// ミント関数
public entry fun mint_achievement_nft(
    passport: &FanPassport,
    global_state: &mut GlobalState,
    ctx: &mut TxContext
) {
    // 全市場解決チェック
    // ポイント計算
    // ティア判定
    // NFTミント
}
```

#### Step 2.2: フロントエンドUI（2-3時間）
**ファイル**: `web/src/pages/Dashboard.tsx` または新規ページ

**実装内容**:
1. 全市場解決チェック
2. NFT獲得ボタン表示
3. ミントモーダル
4. NFT表示

**UI要素**:
```tsx
{allMarketsResolved && (
  <div className="nft-section">
    <h2>🎉 Congratulations!</h2>
    <p>All markets are resolved. Claim your Achievement NFT!</p>
    <button onClick={handleMintNFT} className="btn-primary">
      Mint Achievement NFT
    </button>
  </div>
)}
```

#### Step 2.3: 統合テスト（1-2時間）
**ファイル**: `web/src/__tests__/nft.test.tsx`

**テスト内容**:
- 全市場解決チェック
- NFTミントフロー
- エラーハンドリング

---

### Priority 3: 改善・最適化（オプション）
**所要時間**: 2-4時間

**改善項目**:
1. ポーリング間隔の調整（30秒 → 10秒）
2. 更新インジケーターの追加
3. エラートースト通知
4. ローディング状態の改善
5. アニメーション追加

---

## 📝 実装優先順位

### 最短でデモ可能にする場合
1. ✅ Priority 1: ウォレット統合（1-2時間）
   - フロー3が完全動作
   - 実際の投票が可能

### 完全なフローを実現する場合
1. ✅ Priority 1: ウォレット統合（1-2時間）
2. ✅ Priority 2: NFT機能（4-8時間）
   - フロー5が動作
   - 完全なユーザーフロー実現

### デモの完成度を上げる場合
1. ✅ Priority 1: ウォレット統合
2. ✅ Priority 2: NFT機能
3. ✅ Priority 3: UI改善

---

## 🎯 推奨実装順序

### 最短パス（デモ用）
```
1. ウォレット統合 (1-2時間)
   → フロー3完成
   → デモ可能
```

### 完全実装パス
```
1. ウォレット統合 (1-2時間)
2. NFT機能 - Moveモジュール (2-3時間)
3. NFT機能 - フロントエンド (2-3時間)
4. NFT機能 - テスト (1-2時間)
   → 全フロー完成
```

---

## ✅ チェックリスト

### フロー1-2: 完了 ✅
- [x] Dashboard表示
- [x] Predictionsページ遷移

### フロー3: 部分完了 ⚠️
- [x] 投票UI
- [x] トランザクション構築
- [ ] 実際のウォレット統合
- [ ] 署名動作確認

### フロー4: 完了 ✅
- [x] Predictions結果表示
- [x] Dashboard統計更新
- [x] リアルタイム更新

### フロー5: 未実装 ❌
- [ ] Moveモジュール拡張
- [ ] NFT構造体定義
- [ ] ミント関数実装
- [ ] フロントエンドUI
- [ ] 全市場解決チェック

---

## 📊 現在の状態

**実装完了**: 76%  
**デモ可能**: ✅ はい（ウォレット統合後）  
**完全動作**: ❌ いいえ（NFT機能未実装）

**次のアクション**: Priority 1（ウォレット統合）から開始

