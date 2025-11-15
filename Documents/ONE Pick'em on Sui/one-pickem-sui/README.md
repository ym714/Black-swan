# ONE Pick'em on Sui

Suiブロックチェーン上で動作する予測市場（Prediction Market）アプリケーション。ONE Championshipのイベント（ONE 173）で、ファンが試合結果を予測し、ポイントを獲得できるシステムです。

## 🎯 プロジェクト概要

**ONE Pick'em on Sui** は、以下の3つのレイヤーで構成されています：

1. **Move層（`sui/`）** - ブロックチェーン上のスマートコントラクト
2. **フロントエンド層（`web/`）** - React + TypeScriptのWebアプリケーション
3. **管理スクリプト層（`scripts/`）** - 管理者用のTypeScriptスクリプト

## ✨ 主な機能

- ✅ **予測市場**: Fight Picks（勝者予測）とCrystal Ball（質問予測）
- ✅ **パスポートシステム**: 1アドレス1パスポートのNFTシステム
- ✅ **スコアリング**: 自動ポイント計算とスコアリング
- ✅ **NFT報酬**: ポイントに応じたAchievement NFTの獲得
- ✅ **リアルタイム更新**: 30秒ごとの自動データ更新
- ✅ **ウォレット統合**: @mysten/dapp-kitによる完全なウォレット統合

## 🚀 クイックスタート

### 前提条件

- Node.js v18以上
- npm または yarn
- Sui CLI（最新版推奨）
- Sui Wallet拡張機能（ブラウザ）

### セットアップ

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
   ```

4. **環境変数の設定**
   
   `web/.env`を作成:
   ```bash
   VITE_NETWORK=testnet
   VITE_PACKAGE_ID=<デプロイで取得したPackage ID>
   VITE_GLOBAL_STATE_ID=<デプロイで取得したGlobalState ID>
   VITE_CONFIG_ID=<initで取得したConfig ID>
   ```
   
   `scripts/.env`を作成:
   ```bash
   NETWORK=testnet
   PACKAGE_ID=<Package ID>
   GLOBAL_STATE_ID=<GlobalState ID>
   CONFIG_ID=<Config ID>
   ADMIN_CAP_ID=<AdminCap ID>
   ADMIN_SECRET_KEY=<管理者ウォレットの秘密鍵>
   ```

5. **初期化と市場作成**
   ```bash
   cd scripts
   npm run init
   npm run create:winner
   npm run create:crystal
   ```

6. **フロントエンド起動**
   ```bash
   cd web
   npm run dev
   ```

ブラウザで `http://localhost:5173` にアクセス

詳細は [`QUICK_START.md`](QUICK_START.md) を参照してください。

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
│   │   ├── pages/         # ページコンポーネント
│   │   ├── lib/           # ライブラリ（設定、クエリ、型）
│   │   └── components/   # UIコンポーネント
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
├── config/                 # 設定ファイル
│   ├── markets.winner.json
│   └── markets.crystal.json
│
└── docs/                   # ドキュメント
    ├── STATUS.md          # 実装状況
    ├── guides/            # ガイド
    └── archive/           # アーカイブ
```

## 📚 ドキュメント

- **[実装状況](docs/STATUS.md)** - 現在の実装状況と完成度
- **[クイックスタート](QUICK_START.md)** - セットアップガイド
- **[デプロイガイド](DEPLOYMENT_GUIDE.md)** - デプロイ手順
- **[環境変数](ENV_VARIABLES.md)** - 環境変数の説明
- **[プロジェクトサマリー](PROJECT_SUMMARY.md)** - 詳細なプロジェクト概要

## 🧪 テスト

### Moveテスト
```bash
cd sui
sui move test
```

### フロントエンドテスト
```bash
cd web
npm test
```

### 管理スクリプトテスト
```bash
cd scripts
npm test
```

## 🛠️ 開発

### 管理スクリプトの使用

```bash
cd scripts

# 初期化
npm run init

# 市場作成
npm run create:winner
npm run create:crystal

# 市場解決
npm run resolve

# スコアリング
npm run score
```

詳細は [`scripts/README.md`](scripts/README.md) を参照してください。

## 📊 実装状況

**完成度**: 95%

- ✅ Moveスマートコントラクト
- ✅ フロントエンドUI
- ✅ ウォレット統合
- ✅ 投票機能
- ✅ 結果表示
- ✅ NFT機能
- ✅ 管理スクリプト

詳細は [`docs/STATUS.md`](docs/STATUS.md) を参照してください。

## 🤝 コントリビューション

1. このリポジトリをフォーク
2. フィーチャーブランチを作成 (`git checkout -b feature/AmazingFeature`)
3. 変更をコミット (`git commit -m 'Add some AmazingFeature'`)
4. ブランチにプッシュ (`git push origin feature/AmazingFeature`)
5. プルリクエストを開く

## 📝 ライセンス

このプロジェクトのライセンス情報は、リポジトリのルートにある `LICENSE` ファイルを参照してください。

## 🔗 リンク

- [Sui Documentation](https://docs.sui.io/)
- [@mysten/dapp-kit Documentation](https://sui-typescript-docs.vercel.app/dapp-kit)
- [ONE Championship](https://www.onefc.com/)

---

**注意**: このプロジェクトはテストネットワークでの動作確認済みです。本番環境へのデプロイ前に、十分なテストとセキュリティ監査を行ってください。

