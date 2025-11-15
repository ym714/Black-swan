# 環境変数設定ガイド

このプロジェクトで必要な環境変数の一覧と設定方法です。

## 📁 ディレクトリ別の環境変数

### 1. フロントエンド（`web/`）

**ファイル**: `web/.env` または `web/.env.local`

```bash
# Suiネットワーク設定
VITE_NETWORK=testnet
# オプション: testnet, mainnet, devnet, localnet
# デフォルト: testnet

# Moveモジュールのデプロイ済みオブジェクトID
VITE_PACKAGE_ID=0x...
# デプロイ後に取得したPackage IDを設定

VITE_GLOBAL_STATE_ID=0x...
# デプロイ後に取得したGlobalState Object IDを設定

VITE_CONFIG_ID=0x...
# デプロイ後に取得したConfig Object IDを設定
# 注意: ConfigはGlobalState内に含まれる場合もあります
```

**設定例（テストネット）**:
```bash
VITE_NETWORK=testnet
VITE_PACKAGE_ID=0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef
VITE_GLOBAL_STATE_ID=0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890
VITE_CONFIG_ID=0x7890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890
```

---

### 2. 管理スクリプト（`scripts/`）

**ファイル**: `scripts/.env`

```bash
# Suiネットワーク設定
NETWORK=testnet
# オプション: testnet, mainnet, devnet, localnet

# Moveモジュールのデプロイ済みオブジェクトID
PACKAGE_ID=0x...
GLOBAL_STATE_ID=0x...
CONFIG_ID=0x...
ADMIN_CAP_ID=0x...
# デプロイ後に取得したAdminCap Object IDを設定

# Suiウォレット設定（オプション）
# Sui CLIを使用する場合は、sui client active-addressで設定
# または環境変数で設定
SUI_WALLET_ADDRESS=0x9c1c36b2c27aa947fdb6bd6388ac0ad15c540c358d3f1f57b5a853182deef531
SUI_WALLET_KEY=suiprivkey1qq8mfq9avwxs5aklml8kv6et48kfl3glqwfy88erlh8vfqe86ptlcfkwruw
# 注意: 秘密鍵は絶対に公開しないでください！

# IPFS設定（NFT画像アップロード用、オプション）
WEB3_STORAGE_TOKEN=your_web3_storage_token
# または
PINATA_API_KEY=your_pinata_api_key
PINATA_SECRET_KEY=your_pinata_secret_key
# または
IPFS_METHOD=local
# オプション: web3storage, pinata, local
```

**設定例**:
```bash
NETWORK=testnet
PACKAGE_ID=0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef
GLOBAL_STATE_ID=0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890
CONFIG_ID=0x7890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890
ADMIN_CAP_ID=0xdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890abc
```

---

## 🔍 環境変数の取得方法

### Step 1: Moveモジュールのデプロイ

```bash
cd sui
sui client publish --gas-budget 100000000
```

デプロイ後、以下の情報が表示されます：
- **Package ID**: `0x...`（`VITE_PACKAGE_ID` / `PACKAGE_ID`に設定）
- **Created Objects**: 
  - `GlobalState` → `VITE_GLOBAL_STATE_ID` / `GLOBAL_STATE_ID`
  - `AdminCap` → `ADMIN_CAP_ID`
  - `Config` → `VITE_CONFIG_ID` / `CONFIG_ID`（init関数で作成される場合）

### Step 2: 初期化スクリプトの実行

```bash
cd scripts
npm run init
```

このスクリプトが`GlobalState`と`Config`のObject IDを出力します。

### Step 3: 環境変数ファイルの作成

#### フロントエンド用（`web/.env`）

```bash
cd web
cat > .env << EOF
VITE_NETWORK=testnet
VITE_PACKAGE_ID=<デプロイで取得したPackage ID>
VITE_GLOBAL_STATE_ID=<デプロイで取得したGlobalState ID>
VITE_CONFIG_ID=<initで取得したConfig ID>
EOF
```

#### 管理スクリプト用（`scripts/.env`）

```bash
cd scripts
cat > .env << EOF
NETWORK=testnet
PACKAGE_ID=<デプロイで取得したPackage ID>
GLOBAL_STATE_ID=<デプロイで取得したGlobalState ID>
CONFIG_ID=<initで取得したConfig ID>
ADMIN_CAP_ID=<デプロイで取得したAdminCap ID>
EOF
```

---

## 📝 環境変数の説明

### 必須環境変数

| 変数名 | 用途 | 必須 | デフォルト値 |
|--------|------|------|-------------|
| `VITE_NETWORK` | Suiネットワーク（フロントエンド） | ✅ | `testnet` |
| `VITE_PACKAGE_ID` | デプロイ済みPackage ID（フロントエンド） | ✅ | - |
| `VITE_GLOBAL_STATE_ID` | GlobalState Object ID（フロントエンド） | ✅ | - |
| `VITE_CONFIG_ID` | Config Object ID（フロントエンド） | ⚠️ | - |
| `NETWORK` | Suiネットワーク（スクリプト） | ✅ | `testnet` |
| `PACKAGE_ID` | デプロイ済みPackage ID（スクリプト） | ✅ | - |
| `GLOBAL_STATE_ID` | GlobalState Object ID（スクリプト） | ✅ | - |
| `ADMIN_CAP_ID` | AdminCap Object ID（スクリプト） | ✅ | - |

### オプション環境変数

| 変数名 | 用途 | 必須 |
|--------|------|------|
| `VITE_CONFIG_ID` | Config Object ID（フロントエンド） | ⚠️ |
| `CONFIG_ID` | Config Object ID（スクリプト） | ⚠️ |
| `SUI_WALLET_ADDRESS` | Suiウォレットアドレス（スクリプト） | ❌ |
| `SUI_WALLET_KEY` | Suiウォレット秘密鍵（スクリプト） | ❌ |
| `WEB3_STORAGE_TOKEN` | Web3.Storageトークン（IPFS） | ❌ |
| `PINATA_API_KEY` | Pinata API Key（IPFS） | ❌ |
| `PINATA_SECRET_KEY` | Pinata Secret Key（IPFS） | ❌ |
| `IPFS_METHOD` | IPFSアップロード方法 | ❌ |

---

## 🚀 クイックスタート

### 1. テストネットワークでの設定

```bash
# フロントエンド
cd web
cp .env.example .env  # もし.exampleファイルがあれば
# .envファイルを編集して必要な値を設定

# 管理スクリプト
cd scripts
cp .env.example .env  # もし.exampleファイルがあれば
# .envファイルを編集して必要な値を設定
```

### 2. 環境変数の確認

#### フロントエンド
```bash
cd web
npm run dev
# ブラウザのコンソールで環境変数が正しく読み込まれているか確認
```

#### 管理スクリプト
```bash
cd scripts
node -e "require('dotenv').config(); console.log(process.env.PACKAGE_ID)"
```

---

## ⚠️ 注意事項

1. **`.env`ファイルはGitにコミットしない**
   - `.gitignore`に追加されていることを確認
   - 機密情報（秘密鍵など）を含む可能性があるため

2. **環境変数の命名規則**
   - フロントエンド: `VITE_`プレフィックスが必要（Viteの仕様）
   - 管理スクリプト: プレフィックス不要

3. **ネットワークの一致**
   - フロントエンドとスクリプトで同じネットワークを使用すること
   - `testnet`でデプロイした場合は、両方とも`testnet`を設定

4. **Object IDの形式**
   - SuiのObject IDは`0x`で始まる64文字の16進数文字列
   - 例: `0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef`

---

## 🔧 トラブルシューティング

### 環境変数が読み込まれない

**フロントエンド**:
- `VITE_`プレフィックスが付いているか確認
- 開発サーバーを再起動（`npm run dev`）
- `.env`ファイルが`web/`ディレクトリのルートにあるか確認

**管理スクリプト**:
- `dotenv`パッケージがインストールされているか確認
- `.env`ファイルが`scripts/`ディレクトリのルートにあるか確認

### Object IDが正しくない

- デプロイ時の出力を再確認
- Sui ExplorerでObject IDを検索して存在を確認
- ネットワークが一致しているか確認（testnet/mainnet）

---

## 📚 参考リンク

- [Sui Documentation](https://docs.sui.io/)
- [Vite Environment Variables](https://vitejs.dev/guide/env-and-mode.html)
- [dotenv Documentation](https://github.com/motdotla/dotenv)

