# Wallet互換性レイヤー実装完了

## 問題の原因

`main.tsx`で`SuiWalletProvider`（dapp-kit）に変更したが、既存のページ（`Picks.tsx`, `Dashboard.tsx`など）が`useWallet()`（`walletContext.tsx`）を使用していたため、`WalletContext`が提供されず画面が真っ暗になっていました。

## 解決策

互換性レイヤーを実装し、既存のコードを変更せずに動作するようにしました。

### 実装内容

1. **`walletContext.tsx`の更新**
   - dapp-kitの`useCurrentAccount`と`useSignAndExecuteTransaction`を使用
   - 既存のAPI（`useWallet()`）を維持
   - `signAndExecuteTransaction`をdapp-kitと互換性のある形で提供

2. **`wallet.ts`の更新**
   - dapp-kitの`mutateAsync`と旧APIの両方に対応
   - `Transaction`オブジェクトを直接受け取れるように拡張

3. **`SuiWalletProvider.tsx`の更新**
   - `CompatWalletProvider`（互換性レイヤー）を内包
   - 既存のコードがそのまま動作するように

## 動作確認

### テスト結果

```
✓ Wallet Compatibility Tests: 3 tests passed
```

### 使用方法

既存のコードは変更不要です：

```tsx
// 既存のコード（そのまま動作）
const { connected, address, signAndExecuteTransaction: walletSignFn } = useWallet();

// Transactionを作成
const tx = new Transaction();
tx.moveCall({ /* ... */ });

// 実行（wallet.tsがdapp-kitと互換性を処理）
await signAndExecuteTransaction(tx, walletSignFn);
```

## ファイル変更履歴

1. `src/lib/walletContext.tsx` - dapp-kitベースの互換性レイヤーに変更
2. `src/lib/wallet.ts` - dapp-kitと旧APIの両方に対応
3. `src/providers/SuiWalletProvider.tsx` - 互換性プロバイダーを追加

## 次のステップ（推奨）

段階的に新しいAPIに移行することを推奨します：

1. **新規コード**: `useAppSession`と`useSignAndExecuteTransaction`を使用
2. **既存コード**: そのまま動作するので、時間をかけて段階的に移行

## 注意事項

- `connect()`と`disconnect()`は互換性のため残していますが、実際の動作は`ConnectButton`で行われます
- `signAndExecuteTransaction`は内部的にdapp-kitを使用していますが、既存のAPIを維持しています


