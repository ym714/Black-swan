# DApp Kit Wallet実装 TDD仕様書

## 概要

この仕様書は、ONE Pick'em on Suiアプリケーションにおける「最適なSui Wallet実装」をTDD（Test-Driven Development）で実装するための詳細仕様を定義します。

### 設計目標

1. **dapp-kit を使って "1つの綺麗な Wallet レイヤー" を作る**
2. **その上に「パスポート状態」まで含めたアプリ専用のフックを生やす**
3. **3レイヤー構成で責務を明確に分離**

### Walletの役割

1. **識別**: ウォレットアドレス = Fan Passport所有者のID
2. **権限**: パスポート所有チェック、AdminCapチェック
3. **署名**: `mint_passport` / `answer_market` / NFTミント

---

## アーキテクチャ

### 3レイヤー構成

```
┌─────────────────────────────────────────┐
│ レイヤー3: useAppSession (アプリ専用Hook) │
│  - isConnected, hasPassport, passport  │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│ レイヤー2: WalletStatusCard (UI)        │
│  - ConnectButton統合                    │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│ レイヤー1: SuiWalletProvider (インフラ) │
│  - dapp-kit + react-query               │
└─────────────────────────────────────────┘
```

---

## 依存関係

### 新規追加が必要なパッケージ

```json
{
  "dependencies": {
    "@mysten/dapp-kit": "^0.19.0",
    "@tanstack/react-query": "^5.0.0"
  }
}
```

### 既存パッケージ（使用済み）

- `@mysten/sui`: 既にインストール済み
- `react`, `react-dom`: 既にインストール済み

---

## レイヤー1: SuiWalletProvider（インフラ層）

### 仕様

**ファイル**: `src/providers/SuiWalletProvider.tsx`

**責務**:
- dapp-kitの`SuiClientProvider`と`WalletProvider`を設定
- `@tanstack/react-query`の`QueryClientProvider`を設定
- Testnetネットワークをデフォルトに設定
- `autoConnect`を有効化

**実装詳細**:
- `createNetworkConfig`でtestnetのRPC URLを設定
- `QueryClient`インスタンスを作成
- プロバイダーを階層的にラップ

### テスト仕様

#### テストファイル: `src/providers/__tests__/SuiWalletProvider.test.tsx`

```typescript
describe('SuiWalletProvider', () => {
  it('should render children without crashing', () => {
    // SuiWalletProviderが子要素を正しくレンダリングできること
  });

  it('should provide SuiClient context', () => {
    // useSuiClient()が正しく動作すること
  });

  it('should provide Wallet context', () => {
    // useCurrentWallet()が正しく動作すること
  });

  it('should provide QueryClient context', () => {
    // useQueryClient()が正しく動作すること
  });

  it('should default to testnet network', () => {
    // デフォルトネットワークがtestnetであること
  });

  it('should enable autoConnect', () => {
    // autoConnectが有効になっていること
  });
});
```

---

## レイヤー2: WalletStatusCard（UIコンポーネント）

### 仕様

**ファイル**: `src/components/wallet/WalletStatusCard.tsx`

**責務**:
- ウォレット接続状態を視覚的に表示
- `ConnectButton`を統合
- アドレスを短縮表示（`0x1234...5678`形式）
- 接続状態に応じたヒントメッセージを表示

**UI要件**:
- カード形式のデザイン
- 接続済み: アドレス表示 + 接続インジケーター
- 未接続: "Not connected" + Connectボタン
- ヒントテキスト: "Connect your wallet to mint a Fan Passport and make picks."

**Props**: なし（内部で`useCurrentAccount`を使用）

### テスト仕様

#### テストファイル: `src/components/wallet/__tests__/WalletStatusCard.test.tsx`

```typescript
describe('WalletStatusCard', () => {
  it('should render ConnectButton when not connected', () => {
    // 未接続時にConnectButtonが表示されること
  });

  it('should display "Not connected" when wallet is not connected', () => {
    // 未接続時に"Not connected"が表示されること
  });

  it('should display shortened address when connected', () => {
    // 接続時にアドレスが短縮表示されること（0x1234...5678形式）
  });

  it('should display hint message', () => {
    // ヒントメッセージが表示されること
  });

  it('should update when wallet connection state changes', () => {
    // ウォレット接続状態の変更に応じてUIが更新されること
  });

  it('should handle address shortening correctly', () => {
    // アドレス短縮ロジックが正しく動作すること
    // - 6文字 + "..." + 4文字
    // - 空文字列の場合は空を返す
  });
});
```

---

## レイヤー3: useAppSession（アプリ専用Hook）

### 仕様

**ファイル**: `src/hooks/useAppSession.ts`

**責務**:
- ウォレット接続状態とパスポート所有状態を統合管理
- React Queryでパスポートデータをキャッシュ
- アプリ目線のセッション情報を提供

**戻り値**:
```typescript
{
  address: string | null;           // 現在のウォレットアドレス
  isConnected: boolean;              // ウォレット接続済みか
  hasPassport: boolean;              // パスポート所有済みか
  passport: FanPassport | null;     // パスポートデータ
  passportLoading: boolean;         // パスポート取得中か
}
```

**実装詳細**:
- `useCurrentAccount()`でウォレット接続状態を取得
- `useQuery`で`fetchFanPassport`を呼び出し
- `enabled: !!address`でアドレスがある時のみクエリ実行
- クエリキー: `['passport', address]`

### テスト仕様

#### テストファイル: `src/hooks/__tests__/useAppSession.test.tsx`

```typescript
describe('useAppSession', () => {
  it('should return isConnected=false when wallet is not connected', () => {
    // ウォレット未接続時にisConnectedがfalseであること
  });

  it('should return address when wallet is connected', () => {
    // ウォレット接続時にaddressが設定されること
  });

  it('should fetch passport when address is available', () => {
    // アドレスがある時にfetchFanPassportが呼ばれること
  });

  it('should not fetch passport when address is null', () => {
    // アドレスがnullの時はfetchFanPassportが呼ばれないこと
  });

  it('should return hasPassport=true when passport exists', () => {
    // パスポートが存在する時にhasPassportがtrueであること
  });

  it('should return hasPassport=false when passport does not exist', () => {
    // パスポートが存在しない時にhasPassportがfalseであること
  });

  it('should return passportLoading=true while fetching', () => {
    // パスポート取得中にpassportLoadingがtrueであること
  });

  it('should return passportLoading=false after fetch completes', () => {
    // パスポート取得完了後にpassportLoadingがfalseであること
  });

  it('should update when wallet address changes', () => {
    // ウォレットアドレス変更時にクエリが再実行されること
  });

  it('should handle fetchFanPassport errors gracefully', () => {
    // fetchFanPassportでエラーが発生してもクラッシュしないこと
  });
});
```

---

## トランザクションビルダー: lib/tx.ts

### 仕様

**ファイル**: `src/lib/tx.ts`

**責務**:
- コントラクト呼び出し用のTransactionBlockを構築
- 各トランザクションタイプごとに専用関数を提供

**関数一覧**:

1. `buildMintPassportTx()`
   - `prediction::mint_passport`を呼び出す
   - 引数: `GLOBAL_STATE_ID`

2. `buildAnswerMarketTx(marketId: string, choiceIndex: number)`
   - `prediction::answer_market`を呼び出す
   - 引数: `GLOBAL_STATE_ID`, `marketId`, `choiceIndex` (u8)

**実装詳細**:
- `@mysten/sui/transactions`の`TransactionBlock`を使用
- `PACKAGE_ID`と`GLOBAL_STATE_ID`は`config.ts`からインポート
- 各関数は`TransactionBlock`インスタンスを返す

### テスト仕様

#### テストファイル: `src/lib/__tests__/tx.test.ts`

```typescript
describe('Transaction Builders', () => {
  describe('buildMintPassportTx', () => {
    it('should create a transaction block', () => {
      // TransactionBlockインスタンスが作成されること
    });

    it('should call mint_passport function', () => {
      // mint_passport関数が正しく呼ばれること
    });

    it('should use correct package ID', () => {
      // 正しいPACKAGE_IDが使用されること
    });

    it('should use GLOBAL_STATE_ID as argument', () => {
      // GLOBAL_STATE_IDが引数として渡されること
    });
  });

  describe('buildAnswerMarketTx', () => {
    it('should create a transaction block', () => {
      // TransactionBlockインスタンスが作成されること
    });

    it('should call answer_market function', () => {
      // answer_market関数が正しく呼ばれること
    });

    it('should use correct package ID', () => {
      // 正しいPACKAGE_IDが使用されること
    });

    it('should pass GLOBAL_STATE_ID, marketId, and choiceIndex', () => {
      // 3つの引数が正しく渡されること
    });

    it('should convert choiceIndex to u8 type', () => {
      // choiceIndexがu8型として正しく設定されること
    });

    it('should handle valid marketId strings', () => {
      // 有効なmarketId文字列を正しく処理できること
    });

    it('should handle valid choiceIndex numbers', () => {
      // 有効なchoiceIndex数値を正しく処理できること
    });
  });
});
```

---

## 統合テスト仕様

### テストファイル: `src/__tests__/walletIntegration.test.tsx`

```typescript
describe('Wallet Integration', () => {
  it('should provide complete wallet flow', () => {
    // 1. SuiWalletProviderでラップ
    // 2. WalletStatusCardが表示される
    // 3. useAppSessionで状態を取得できる
    // 4. 接続 → パスポート取得 → ピック作成のフローが動作すること
  });

  it('should handle network changes', () => {
    // ネットワーク変更時に適切にリセットされること
  });

  it('should handle account changes', () => {
    // アカウント変更時にパスポートクエリが再実行されること
  });

  it('should use transaction builders correctly', () => {
    // buildMintPassportTxとbuildAnswerMarketTxが
    // useSignAndExecuteTransactionと正しく連携すること
  });
});
```

---

## 実装順序（TDDサイクル）

### Phase 1: インフラ層の実装

1. ✅ **依存関係のインストール**
   ```bash
   npm install @mysten/dapp-kit @tanstack/react-query
   ```

2. ✅ **テスト作成**: `SuiWalletProvider.test.tsx`
3. ✅ **実装**: `SuiWalletProvider.tsx`
4. ✅ **テスト実行**: すべてのテストがパスすることを確認
5. ✅ **main.tsx更新**: `SuiWalletProvider`でラップ

### Phase 2: トランザクションビルダーの実装

1. ✅ **テスト作成**: `tx.test.ts`
2. ✅ **実装**: `tx.ts`
3. ✅ **テスト実行**: すべてのテストがパスすることを確認

### Phase 3: UIコンポーネントの実装

1. ✅ **テスト作成**: `WalletStatusCard.test.tsx`
2. ✅ **実装**: `WalletStatusCard.tsx`
3. ✅ **スタイリング**: Tailwind CSSでカードデザイン
4. ✅ **テスト実行**: すべてのテストがパスすることを確認

### Phase 4: アプリ専用Hookの実装

1. ✅ **テスト作成**: `useAppSession.test.tsx`
2. ✅ **実装**: `useAppSession.ts`
3. ✅ **テスト実行**: すべてのテストがパスすることを確認

### Phase 5: 統合とリファクタリング

1. ✅ **既存コードのリファクタリング**:
   - `walletContext.tsx`の使用箇所を`useAppSession`に置き換え
   - `WalletButton.tsx`を`WalletStatusCard`に置き換え
   - 各ページの`fetchFanPassport`呼び出しを`useAppSession`に置き換え

2. ✅ **統合テスト作成**: `walletIntegration.test.tsx`
3. ✅ **統合テスト実行**: すべてのテストがパスすることを確認

4. ✅ **E2E動作確認**:
   - ウォレット接続フロー
   - パスポート取得フロー
   - ピック作成フロー

---

## 既存コードとの統合

### 置き換え対象

1. **`src/lib/walletContext.tsx`**
   - レガシー実装として残すが、新規コードでは使用しない
   - 段階的に`useAppSession`に移行

2. **`src/components/WalletButton.tsx`**
   - `WalletStatusCard`に置き換え
   - 既存の使用箇所を更新

3. **各ページでの`fetchFanPassport`直接呼び出し**
   - `Dashboard.tsx`, `Passport.tsx`, `Crystal.tsx`, `Picks.tsx`など
   - `useAppSession`を使用するように変更

### 移行例

**Before**:
```tsx
const { connected, address } = useWallet();
const [passport, setPassport] = useState<FanPassport | null>(null);

useEffect(() => {
  if (address) {
    fetchFanPassport(address).then(setPassport);
  }
}, [address]);
```

**After**:
```tsx
const { isConnected, hasPassport, passport, passportLoading } = useAppSession();
```

---

## エラーハンドリング

### 考慮すべきエラーケース

1. **ウォレット未インストール**
   - `ConnectButton`が適切にハンドリング
   - エラーメッセージ表示

2. **ネットワーク不一致**
   - `useNetwork()`でチェック
   - Banner表示で警告

3. **パスポート取得エラー**
   - `useAppSession`内でエラーをキャッチ
   - `hasPassport = false`として扱う

4. **トランザクション実行エラー**
   - `useSignAndExecuteTransaction`の`onError`でハンドリング
   - ユーザーにエラーメッセージを表示

---

## パフォーマンス考慮事項

1. **React Queryのキャッシュ**
   - パスポートデータは自動的にキャッシュされる
   - アドレス変更時に自動的に再フェッチ

2. **クエリの無効化**
   - トランザクション成功後に`queryClient.invalidateQueries(['passport', address])`を呼ぶ

3. **不要な再レンダリングの防止**
   - `useAppSession`の戻り値を`useMemo`で最適化（必要に応じて）

---

## セキュリティ考慮事項

1. **AdminCapの扱い**
   - AdminCapは**絶対に**フロントエンドに持ち込まない
   - 管理スクリプトは`scripts/`で完結

2. **秘密鍵の扱い**
   - ウォレット拡張機能に委譲
   - アプリ側で秘密鍵を扱わない

3. **ネットワーク検証**
   - 本番環境ではtestnet固定
   - ネットワーク不一致時は警告表示

---

## 完了基準

### 必須要件

- [ ] すべてのユニットテストがパスする
- [ ] 統合テストがパスする
- [ ] `SuiWalletProvider`が`main.tsx`で使用されている
- [ ] `WalletStatusCard`がダッシュボード/ヘッダーに表示される
- [ ] `useAppSession`が主要ページで使用されている
- [ ] `buildMintPassportTx`と`buildAnswerMarketTx`が実装されている
- [ ] 既存の`walletContext.tsx`依存コードが移行されている

### 推奨要件

- [ ] ネットワーク不一致時のBanner表示
- [ ] トランザクション成功後の自動リフレッシュ
- [ ] エラーハンドリングの統一
- [ ] ローディング状態の適切な表示

---

## 参考資料

- [@mysten/dapp-kit Documentation](https://sui-typescript-docs.vercel.app/dapp-kit)
- [@tanstack/react-query Documentation](https://tanstack.com/query/latest)
- [Sui Wallet Standard](https://github.com/MystenLabs/sui/tree/main/sdk/wallet-adapter/wallet-standard)

---

## 変更履歴

- 2024-XX-XX: 初版作成

