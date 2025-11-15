# クイックスタートガイド

## 現在の状態

✅ Node.js v24.10.0 インストール済み
✅ npm 11.6.0 インストール済み
✅ Sui CLI 1.59.1 インストール済み
✅ Moveモジュール ビルド成功
✅ 依存関係 インストール済み
✅ Suiクライアント 設定済み

## 次のステップ

### 1. Moveモジュールのデプロイ（まだの場合）

```bash
cd sui
sui client publish --gas-budget 100000000
```

デプロイ後、以下の情報を記録:
- Package ID
- GlobalState Object ID
- AdminCap Object ID

### 2. 環境変数の設定

#### フロントエンド (web/.env)

```bash
cd web
cat > .env << EOL
VITE_NETWORK=testnet
VITE_PACKAGE_ID=<デプロイで取得したPackage ID>
VITE_GLOBAL_STATE_ID=<デプロイで取得したGlobalState ID>
VITE_CONFIG_ID=<initで取得したConfig ID>
EOL
```

#### 管理スクリプト (scripts/.env)

```bash
cd scripts
cat > .env << EOL
NETWORK=testnet
PACKAGE_ID=<デプロイで取得したPackage ID>
GLOBAL_STATE_ID=<デプロイで取得したGlobalState ID>
CONFIG_ID=<initで取得したConfig ID>
ADMIN_CAP_ID=<デプロイで取得したAdminCap ID>
ADMIN_SECRET_KEY=<管理者ウォレットの秘密鍵>
EOL
```

### 3. 初期化と市場作成

```bash
cd scripts
npm run init
npm run create:winner
npm run create:crystal
```

### 4. フロントエンド起動

```bash
cd web
npm run dev
```

ブラウザで http://localhost:5173 にアクセス

## トラブルシューティング

- 環境変数が読み込まれない場合: 開発サーバーを再起動
- ウォレット接続できない場合: Sui Wallet拡張機能をインストール
- トランザクションが失敗する場合: テストネットのSUIを取得 (sui client faucet)
