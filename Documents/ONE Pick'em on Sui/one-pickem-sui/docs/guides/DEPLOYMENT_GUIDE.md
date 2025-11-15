# 本番環境デプロイ準備ガイド

## 📋 デプロイ前チェックリスト

### 1. Moveモジュールのビルド確認 ✅

```bash
cd sui
sui move build
```

**確認事項**:
- [ ] ビルドエラーがないこと
- [ ] 警告を確認し、必要に応じて修正
- [ ] テストが全てパスすること (`sui move test`)

---

### 2. 環境変数の設定

#### Moveモジュールデプロイ用
```bash
# .env ファイルに設定
NETWORK=mainnet  # または testnet
PACKAGE_ID=<deployed_package_id>
GLOBAL_STATE_ID=<global_state_object_id>
ADMIN_CAP_ID=<admin_cap_object_id>
```

#### フロントエンド用
```bash
# web/.env ファイルに設定
VITE_PACKAGE_ID=<deployed_package_id>
VITE_GLOBAL_STATE_ID=<global_state_object_id>
VITE_CONFIG_ID=<config_object_id>
VITE_NETWORK=mainnet  # または testnet
```

---

### 3. NFT画像アセットの準備

#### Step 1: 画像生成
```bash
cd scripts
npm run generate:nft-images
```

これにより、以下のファイルが生成されます:
- `web/public/images/nft-tier-1.svg`
- `web/public/images/nft-tier-2.svg`
- `web/public/images/nft-tier-3.svg`
- `web/public/images/nft-tier-4.svg`
- `web/public/images/nft-tier-5.svg`
- `web/public/images/nft-preview.svg`

#### Step 2: IPFSアップロード（オプション）

**Web3.Storageを使用する場合**:
```bash
# .env に設定
WEB3_STORAGE_TOKEN=<your_web3_storage_token>
IPFS_METHOD=web3storage

npm run upload:ipfs
```

**Pinataを使用する場合**:
```bash
# .env に設定
PINATA_API_KEY=<your_pinata_api_key>
PINATA_SECRET_KEY=<your_pinata_secret_key>
IPFS_METHOD=pinata

npm run upload:ipfs
```

**ローカルIPFSノードを使用する場合**:
```bash
# IPFSノードを起動
ipfs daemon

# .env に設定
IPFS_METHOD=local

npm run upload:ipfs
```

アップロード後、`web/public/images/nft-metadata.json`が生成され、IPFS URLが含まれます。

---

### 4. Moveモジュールのデプロイ

#### Step 1: ウォレットの準備
```bash
# Sui CLIでウォレットを設定
sui client active-address
sui client active-env
```

#### Step 2: デプロイ
```bash
cd sui
sui client publish --gas-budget 100000000
```

#### Step 3: デプロイ結果の確認
デプロイ後、以下の情報を記録:
- Package ID
- GlobalState Object ID
- AdminCap Object ID
- Config Object ID (init関数で作成される場合)

#### Step 4: 環境変数の更新
デプロイされたオブジェクトIDを環境変数に設定

---

### 5. 初期化とセットアップ

#### Step 1: イベント作成
```bash
cd scripts
npm run init
```

#### Step 2: 市場作成
```bash
# Winner markets
npm run create:winner

# Crystal markets
npm run create:crystal
```

**重要**: 作成されたMarket IDを記録してください（解決時に必要）

---

### 6. フロントエンドのビルドとデプロイ

#### Step 1: ビルド
```bash
cd web
npm run build
```

#### Step 2: デプロイ
ビルドされた`dist`フォルダをホスティングサービスにデプロイ:
- Vercel
- Netlify
- GitHub Pages
- その他の静的ホスティング

---

### 7. テストネットワークでの動作確認

#### Step 1: テストネットワークでの検証
```bash
cd scripts
npm run verify:testnet
```

#### Step 2: 手動テスト
1. ウォレット接続
2. パスポート作成
3. 市場への投票
4. 市場の解決（管理者）
5. ピックのスコアリング（管理者）
6. NFTミント
7. NFT表示確認

---

## 🔒 セキュリティチェックリスト

### Moveモジュール
- [ ] AdminCapの管理方法を確認
- [ ] 権限チェックが適切に実装されているか
- [ ] リエントランシー攻撃対策
- [ ] 整数オーバーフロー対策（Moveが自動的に処理）

### フロントエンド
- [ ] 環境変数が公開されていないか確認
- [ ] ウォレット接続のセキュリティ
- [ ] トランザクション署名前の確認
- [ ] エラーハンドリングの適切性

---

## 📊 パフォーマンス最適化

### Moveモジュール
- [ ] ベクトル操作の効率性
- [ ] ガス消費量の最適化
- [ ] 大量データでの動作確認

### フロントエンド
- [ ] 画像の最適化（SVG使用で軽量）
- [ ] リクエスト数の最小化
- [ ] キャッシュ戦略の実装

---

## 🧪 テスト実行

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

### 統合テスト
```bash
cd scripts
npm run test:all
npm run test:nft-integration
npm run test:performance
```

---

## 📝 デプロイ後の確認事項

### 1. 動作確認
- [ ] ウォレット接続が動作する
- [ ] パスポート作成が動作する
- [ ] 投票機能が動作する
- [ ] 市場解決が動作する
- [ ] スコアリングが動作する
- [ ] NFTミントが動作する
- [ ] NFT表示が動作する

### 2. モニタリング
- [ ] エラーログの監視
- [ ] トランザクション成功率の監視
- [ ] パフォーマンスメトリクスの監視

### 3. ドキュメント
- [ ] APIドキュメントの更新
- [ ] ユーザーガイドの作成
- [ ] 管理者ガイドの作成

---

## 🚨 トラブルシューティング

### よくある問題

#### 1. NFTミントが失敗する
**原因**: 
- 全ての市場が解決されていない
- Market/UserPickオブジェクトが所有オブジェクトでない
- 既にNFTをミント済み

**解決策**:
- 市場解決状況を確認
- オブジェクトの所有権を確認
- NFT所有状況を確認

#### 2. トランザクション構築エラー
**原因**:
- ベクトルの構築方法が間違っている
- 型の不一致

**解決策**:
- `tx.makeMoveVec`の使用方法を確認
- 型の完全修飾名を確認

#### 3. IPFS画像が表示されない
**原因**:
- IPFS URLが正しくない
- ゲートウェイが利用できない

**解決策**:
- メタデータファイルを確認
- 代替ゲートウェイを使用
- ローカル画像にフォールバック

---

## 📚 参考リソース

- [Sui Documentation](https://docs.sui.io/)
- [Sui Move Documentation](https://docs.sui.io/build/move)
- [Sui SDK Documentation](https://docs.sui.io/build/sui-typescript-sdk)
- [IPFS Documentation](https://docs.ipfs.io/)

---

## ✅ デプロイ準備完了チェックリスト

- [ ] Moveモジュールのビルド成功
- [ ] 全てのテストがパス
- [ ] 環境変数の設定完了
- [ ] NFT画像アセットの準備完了
- [ ] IPFSアップロード完了（オプション）
- [ ] テストネットワークでの動作確認完了
- [ ] セキュリティチェック完了
- [ ] パフォーマンステスト完了
- [ ] ドキュメント更新完了

---

## 🎉 デプロイ準備完了

全てのチェックリスト項目が完了したら、本番環境へのデプロイ準備が整いました！

**次のステップ**:
1. テストネットワークで最終確認
2. 本番環境へのデプロイ
3. 動作確認とモニタリング

