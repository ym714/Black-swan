# @mysten/dapp-kit 導入ガイド

このドキュメントでは、`@mysten/dapp-kit` を使用して Sui ウォレット接続機能を実装する方法を説明します。

## 目次

1. [概要](#概要)
2. [インストール](#インストール)
3. [プロバイダの設定](#プロバイダの設定)
4. [ウォレット接続コンポーネント](#ウォレット接続コンポーネント)
5. [スタイリング](#スタイリング)
6. [トランザクションの実行](#トランザクションの実行)
7. [使用例](#使用例)

---

## 概要

`@mysten/dapp-kit` は、Sui ブロックチェーンアプリケーションでウォレット接続とトランザクション処理を簡単に実装するための公式ライブラリです。

### 主な機能

- **ウォレット接続**: Sui Wallet などのウォレット拡張機能との接続
- **トランザクション実行**: 署名付きトランザクションの送信
- **アカウント管理**: 現在のアカウント情報の取得
- **ネットワーク管理**: testnet/mainnet/devnet の切り替え

---

## インストール

### 1. 必要なパッケージのインストール

```bash
cd web
npm install @mysten/dapp-kit @tanstack/react-query
npm install @mysten/sui.js  # 既に入っている場合はスキップ可
```

### 2. CSS のインポート

`main.tsx` または `App.tsx` の最上位で、dapp-kit の CSS をインポートします：

```tsx
// src/main.tsx
import '@mysten/dapp-kit/dist/index.css';
```

---

## プロバイダの設定

### SuiWalletProvider コンポーネントの作成

`src/providers/SuiWalletProvider.tsx` を作成します：

```tsx
// src/providers/SuiWalletProvider.tsx
import { ReactNode } from 'react';
import {
  SuiClientProvider,
  WalletProvider,
  createNetworkConfig,
} from '@mysten/dapp-kit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { getFullnodeUrl } from '@mysten/sui/client';

// ネットワーク設定
const { networkConfig } = createNetworkConfig({
  testnet: { url: getFullnodeUrl('testnet') },
  // 必要に応じて mainnet / devnet も追加可能
  // mainnet: { url: getFullnodeUrl('mainnet') },
  // devnet: { url: getFullnodeUrl('devnet') },
});

// React Query の設定
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

type Props = { children: ReactNode };

export function SuiWalletProvider({ children }: Props) {
  return (
    <SuiClientProvider networks={networkConfig} defaultNetwork="testnet">
      <QueryClientProvider client={queryClient}>
        <WalletProvider autoConnect>
          {children}
        </WalletProvider>
      </QueryClientProvider>
    </SuiClientProvider>
  );
}
```

### アプリ全体をラップ

`src/main.tsx` で `SuiWalletProvider` でアプリ全体をラップします：

```tsx
// src/main.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { SuiWalletProvider } from './providers/SuiWalletProvider';
import './index.css';
import '@mysten/dapp-kit/dist/index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SuiWalletProvider>
      <App />
    </SuiWalletProvider>
  </React.StrictMode>,
);
```

---

## ウォレット接続コンポーネント

### WalletConnectCard コンポーネント

`src/components/WalletConnectCard.tsx` を作成します：

```tsx
// src/components/WalletConnectCard.tsx
import { ConnectButton, useCurrentAccount } from '@mysten/dapp-kit';

function shorten(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export const WalletConnectCard: React.FC = () => {
  const account = useCurrentAccount();

  return (
    <div className="wallet-card">
      <div className="wallet-card__info">
        <div className="wallet-card__label">Sui Wallet</div>
        <div className="wallet-card__address">
          {account ? shorten(account.address) : 'Not connected'}
        </div>
        <div className="wallet-card__hint">
          Connect your wallet to start making picks.
        </div>
      </div>
      <div className="wallet-card__action">
        {/* 標準の綺麗なUI付き Connect ボタン */}
        <ConnectButton />
      </div>
    </div>
  );
};
```

### 使用例

```tsx
// src/components/Header.tsx
import { WalletConnectCard } from './WalletConnectCard';

export const Header: React.FC = () => {
  return (
    <header className="app-header">
      <div className="app-header__left">
        <div className="app-logo">ONE Pick'em on Sui</div>
      </div>
      <div className="app-header__right">
        <WalletConnectCard />
      </div>
    </header>
  );
};
```

---

## スタイリング

### CSS スタイルの追加

`src/index.css` または `src/styles/global.css` に以下のスタイルを追加します：

```css
/* Wallet Card Styles */
.wallet-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-radius: 16px;
  background: radial-gradient(circle at top left, #2f80ed33, #000000dd);
  border: 1px solid #333;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.6);
  color: #f5f7ff;
  gap: 16px;
}

.wallet-card__info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.wallet-card__label {
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.7;
}

.wallet-card__address {
  font-size: 18px;
  font-weight: 600;
}

.wallet-card__hint {
  font-size: 12px;
  opacity: 0.7;
}

.wallet-card__action {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

/* dapp-kit の ConnectButton のスタイル調整 */
.wallet-card .mysten-connect-button {
  border-radius: 999px;
  padding: 8px 18px;
  font-weight: 600;
  font-size: 14px;
}
```

---

## トランザクションの実行

### useSignAndExecuteTransaction フックの使用

署名付きトランザクションを実行するには、`useSignAndExecuteTransaction` フックを使用します：

```tsx
import { Transaction } from '@mysten/sui/transactions';
import { useSignAndExecuteTransaction, useCurrentAccount } from '@mysten/dapp-kit';
import { PACKAGE_ID, GLOBAL_STATE_ID } from '../lib/config';

const MyComponent = () => {
  const account = useCurrentAccount();
  const { mutate: signAndExecute, isPending } = useSignAndExecuteTransaction();

  const handleAnswer = (marketId: string, choiceIndex: number) => {
    if (!account) {
      alert('Please connect your wallet first');
      return;
    }

    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::prediction::answer_market`,
      arguments: [
        tx.object(GLOBAL_STATE_ID),
        tx.object(marketId),
        tx.pure(choiceIndex, 'u8'),
      ],
    });

    signAndExecute(
      {
        transaction: tx,
        options: { showEffects: true },
      },
      {
        onSuccess: (res) => {
          console.log('Transaction successful:', res.digest);
          // 成功時の処理（例: データの再読み込み）
        },
        onError: (err) => {
          console.error('Transaction failed:', err);
          alert('Transaction failed. Please try again.');
        },
      },
    );
  };

  return (
    <button onClick={() => handleAnswer('market-id', 0)} disabled={isPending}>
      {isPending ? 'Processing...' : 'Submit Answer'}
    </button>
  );
};
```

---

## 使用例

### 1. 現在のアカウント情報の取得

```tsx
import { useCurrentAccount } from '@mysten/dapp-kit';

const MyComponent = () => {
  const account = useCurrentAccount();

  if (!account) {
    return <div>Please connect your wallet</div>;
  }

  return <div>Connected: {account.address}</div>;
};
```

### 2. ウォレット接続状態の確認

```tsx
import { useCurrentAccount, useWallets } from '@mysten/dapp-kit';

const MyComponent = () => {
  const account = useCurrentAccount();
  const wallets = useWallets();

  return (
    <div>
      <p>Connected: {account ? 'Yes' : 'No'}</p>
      <p>Available wallets: {wallets.length}</p>
    </div>
  );
};
```

### 3. 複数のトランザクションをバッチ実行

```tsx
import { Transaction } from '@mysten/sui/transactions';
import { useSignAndExecuteTransaction } from '@mysten/dapp-kit';

const MyComponent = () => {
  const { mutate: signAndExecute } = useSignAndExecuteTransaction();

  const handleBatchTransaction = () => {
    const tx = new Transaction();
    
    // 複数の moveCall を追加
    tx.moveCall({
      target: `${PACKAGE_ID}::prediction::answer_market`,
      arguments: [/* ... */],
    });
    
    tx.moveCall({
      target: `${PACKAGE_ID}::prediction::answer_market`,
      arguments: [/* ... */],
    });

    signAndExecute({ transaction: tx });
  };

  return <button onClick={handleBatchTransaction}>Submit All</button>;
};
```

---

## よくある問題と解決方法

### 1. ウォレットが検出されない

**問題**: `ConnectButton` をクリックしてもウォレットが表示されない

**解決方法**:
- Sui Wallet 拡張機能がインストールされているか確認
- ブラウザを再起動
- `WalletProvider` の `autoConnect` プロパティを確認

### 2. トランザクションが失敗する

**問題**: トランザクションが実行されない、またはエラーが発生する

**解決方法**:
- ネットワーク設定が正しいか確認（testnet/mainnet）
- ガス代が十分にあるか確認
- トランザクションの引数が正しいか確認
- コンソールでエラーメッセージを確認

### 3. スタイルが適用されない

**問題**: `ConnectButton` のスタイルが適用されない

**解決方法**:
- `@mysten/dapp-kit/dist/index.css` がインポートされているか確認
- CSS の優先順位を確認（`!important` を使用する場合もある）

---

## 参考リンク

- [@mysten/dapp-kit 公式ドキュメント](https://sui-typescript-docs.vercel.app/dapp-kit)
- [Sui TypeScript SDK](https://sui-typescript-docs.vercel.app/)
- [React Query ドキュメント](https://tanstack.com/query/latest)

---

## まとめ

このガイドに従うことで、`@mysten/dapp-kit` を使用して Sui ウォレット接続機能を簡単に実装できます。

主なポイント:
1. ✅ `SuiWalletProvider` でアプリ全体をラップ
2. ✅ `WalletConnectCard` コンポーネントで接続UIを提供
3. ✅ `useSignAndExecuteTransaction` でトランザクションを実行
4. ✅ 適切なスタイリングで UI を整える

質問や問題がある場合は、プロジェクトの Issue で報告してください。

