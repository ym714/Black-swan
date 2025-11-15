# 全フロー実行に必要なもの

ユーザーフローを完全に実行するために必要なものの完全ガイドです。

## 🎯 ユーザーフロー

1. Dashboard見る
2. Dashboard上の「Picks & Crystal」のリンクを押す
3. PickとCrystalの投票をする（署名付き）
4. 投票の結果がわかるごとに、Picks & Crystalのページでは結果が、Dashboardでは全体のチャートが動く
5. 全てのマーケットが閉じると、獲得したポイントに応じたNFTを獲得することができる

---

## 📋 必要なもの一覧

### 1. 開発環境・ツール

#### 必須ツール

- **Node.js** (v18以上推奨)
  ```bash
  node --version  # v18.0.0以上を確認
  ```

- **npm** または **yarn**
  ```bash
  npm --version  # 9.0.0以上を確認
  ```

- **Sui CLI**
  ```bash
  sui --version  # 最新版を推奨
  # インストール方法: https://docs.sui.io/build/install
  ```

- **Git**
  ```bash
  git --version
  ```

#### オプションツール

- **Sui Wallet** ブラウザ拡張機能
  - Chrome/Edge: [Sui Wallet Extension](https://chrome.google.com/webstore)
  - ユーザーが投票する際に必要

---

### 2. ブロックチェーン環境

#### テストネットワーク（推奨）

- **Sui Testnet** へのアクセス
  - RPC URL: `https://fullnode.testnet.sui.io:443`
  - 自動的に設定されます（環境変数で変更可能）

#### 本番ネットワーク（オプション）

- **Sui Mainnet** へのアクセス
  - RPC URL: `https://fullnode.mainnet.sui.io:443`
  - 本番環境での実行時のみ必要

---

### 3. 環境変数の設定

#### フロントエンド（`web/.env`）

```bash
# Suiネットワーク設定
VITE_NETWORK=testnet

# Moveモジュールのデプロイ済みオブジェクトID
VITE_PACKAGE_ID=0x...
VITE_GLOBAL_STATE_ID=0x...
VITE_CONFIG_ID=0x...
```

#### 管理スクリプト（`scripts/.env`）

```bash
# Suiネットワーク設定
NETWORK=testnet

# Moveモジュールのデプロイ済みオブジェクトID
PACKAGE_ID=0x...
GLOBAL_STATE_ID=0x...
CONFIG_ID=0x...
ADMIN_CAP_ID=0x...

# 管理者ウォレット（市場解決・スコアリング用）
ADMIN_SECRET_KEY=0x...
```

**詳細**: `ENV_VARIABLES.md` を参照

---

### 4. Moveモジュールのデプロイ

#### Step 1: Moveモジュールのビルド

```bash
cd sui
sui move build
```

#### Step 2: デプロイ

```bash
sui client publish --gas-budget 100000000
```

**出力から取得する情報**:
- `Package ID` → `VITE_PACKAGE_ID` / `PACKAGE_ID`
- `GlobalState Object ID` → `VITE_GLOBAL_STATE_ID` / `GLOBAL_STATE_ID`
- `AdminCap Object ID` → `ADMIN_CAP_ID`

#### Step 3: 初期化

```bash
cd scripts
npm run init
```

**出力から取得する情報**:
- `Config Object ID` → `VITE_CONFIG_ID` / `CONFIG_ID`

---

### 5. 市場データの準備

#### Step 1: Winner市場の作成

```bash
cd scripts
npm run create:winner
```

**必要なファイル**: `config/markets.winner.json`
```json
[
  {
    "fighter1": "Fighter A",
    "fighter2": "Fighter B"
  },
  ...
]
```

#### Step 2: Crystal市場の作成

```bash
npm run create:crystal
```

**必要なファイル**: `config/markets.crystal.json`
```json
[
  {
    "question": "Question text",
    "options": ["Option 1", "Option 2", "Option 3"]
  },
  ...
]
```

---

### 6. フロントエンドのセットアップ

#### Step 1: 依存関係のインストール

```bash
cd web
npm install
```

#### Step 2: 環境変数の設定

```bash
# .envファイルを作成
cat > .env << EOF
VITE_NETWORK=testnet
VITE_PACKAGE_ID=<デプロイで取得したPackage ID>
VITE_GLOBAL_STATE_ID=<デプロイで取得したGlobalState ID>
VITE_CONFIG_ID=<initで取得したConfig ID>
EOF
```

#### Step 3: 開発サーバーの起動

```bash
npm run dev
```

**アクセス**: `http://localhost:5173`（またはViteが割り当てたポート）

---

### 7. ウォレットの準備

#### ユーザー側（投票用）

1. **Sui Wallet拡張機能のインストール**
   - Chrome/Edge: [Sui Wallet Extension](https://chrome.google.com/webstore)
   - Firefox: [Sui Wallet Extension](https://addons.mozilla.org)

2. **ウォレットの作成**
   - 拡張機能を開く
   - 「Create New Wallet」を選択
   - シードフレーズを安全に保管

3. **テストネットワークの設定**
   - Sui Walletで「Testnet」ネットワークを選択
   - テストネットのSUIを取得（Faucetから）

#### 管理者側（市場解決・スコアリング用）

1. **Sui CLIでウォレット設定**
   ```bash
   sui client new-address
   sui client active-address
   ```

2. **テストネットのSUIを取得**
   ```bash
   sui client faucet
   ```

3. **環境変数に設定**
   ```bash
   # scripts/.env
   ADMIN_SECRET_KEY=<ウォレットの秘密鍵>
   ```

---

## 🚀 実行手順

### Phase 1: 初期セットアップ

1. **リポジトリのクローン**
   ```bash
   git clone <repository-url>
   cd one-pickem-sui
   ```

2. **依存関係のインストール**
   ```bash
   # フロントエンド
   cd web && npm install && cd ..
   
   # 管理スクリプト
   cd scripts && npm install && cd ..
   ```

3. **Moveモジュールのデプロイ**
   ```bash
   cd sui
   sui move build
   sui client publish --gas-budget 100000000
   # 出力されたObject IDを記録
   ```

4. **環境変数の設定**
   - `web/.env` を作成・設定
   - `scripts/.env` を作成・設定

5. **初期化**
   ```bash
   cd scripts
   npm run init
   # Config IDを記録して環境変数に追加
   ```

6. **市場の作成**
   ```bash
   npm run create:winner
   npm run create:crystal
   ```

### Phase 2: フロントエンドの起動

```bash
cd web
npm run dev
```

ブラウザで `http://localhost:5173` にアクセス

### Phase 3: ユーザーフローの実行

#### 1. Dashboard見る
- ブラウザでアプリを開く
- Dashboardが表示されることを確認

#### 2. 「Picks & Crystal」のリンクを押す
- Dashboard上の「Picks & Crystal」ボタンをクリック
- `/predictions` ページに遷移することを確認

#### 3. PickとCrystalの投票をする（署名付き）
- Sui Walletを接続
- Fight Picksでファイターを選択
- Crystal Ballで質問に回答
- 「Save All Predictions」をクリック
- ウォレットで署名を承認
- トランザクションが成功することを確認

#### 4. 投票結果の確認
- Predictionsページで結果バッジ（✅/❌）が表示されることを確認
- Dashboardで統計が更新されることを確認（30秒ごとに自動更新）

#### 5. NFTの獲得（管理者操作が必要）

**管理者が実行する操作**:

1. **市場の解決**
   ```bash
   cd scripts
   # config/resolve.jsonを作成
   npm run resolve
   ```

2. **ピックのスコアリング**
   ```bash
   npm run score
   ```

3. **ユーザー側でNFTミント**
   - Dashboardに「Mint Achievement NFT」セクションが表示される
   - ボタンをクリックしてNFTをミント
   - ウォレットで署名を承認

---

## ⚠️ トラブルシューティング

### ウォレット接続できない

**原因**:
- Sui Wallet拡張機能がインストールされていない
- ネットワーク設定が一致していない

**解決策**:
- Sui Wallet拡張機能をインストール
- ウォレットとアプリで同じネットワーク（testnet/mainnet）を使用

### トランザクションが失敗する

**原因**:
- ガス代が不足
- 環境変数が正しく設定されていない
- オブジェクトIDが間違っている

**解決策**:
- テストネットのSUIを取得: `sui client faucet`
- 環境変数を再確認
- デプロイ時のObject IDを再確認

### 市場が表示されない

**原因**:
- 市場が作成されていない
- イベントIDが一致していない

**解決策**:
- `npm run create:winner` と `npm run create:crystal` を実行
- イベントIDを確認（デフォルトは`1`）

### NFTミントができない

**原因**:
- 全ての市場が解決されていない
- ピックがスコアリングされていない
- 既にNFTをミント済み

**解決策**:
- 全ての市場を解決: `npm run resolve`
- ピックをスコアリング: `npm run score`
- NFT所有状況を確認

---

## 📊 チェックリスト

### セットアップ完了チェック

- [ ] Node.jsがインストールされている
- [ ] Sui CLIがインストールされている
- [ ] Sui Wallet拡張機能がインストールされている
- [ ] Moveモジュールがデプロイされている
- [ ] 環境変数が設定されている
- [ ] 市場が作成されている
- [ ] フロントエンドが起動している

### ユーザーフロー実行チェック

- [ ] Dashboardが表示される
- [ ] 「Picks & Crystal」ボタンが動作する
- [ ] ウォレット接続ができる
- [ ] 投票ができる（署名付き）
- [ ] 結果が表示される
- [ ] Dashboardのチャートが更新される
- [ ] NFTミントができる（全ての市場解決後）

---

## 📚 参考ドキュメント

- **環境変数**: `ENV_VARIABLES.md`
- **デプロイガイド**: `DEPLOYMENT_GUIDE.md`
- **セットアップ**: `web/SETUP.md`
- **スクリプト**: `scripts/README.md`

---

## 🎉 準備完了！

上記のすべての項目が完了すれば、ユーザーフローを完全に実行できます。

**次のステップ**:
1. セットアップを完了
2. テストネットワークで動作確認
3. 本番環境へのデプロイ（オプション）

