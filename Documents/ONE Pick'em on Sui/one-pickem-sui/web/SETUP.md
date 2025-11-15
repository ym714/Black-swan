# Setup Guide

## 1. Install Dependencies

```bash
cd web
npm install
```

## 2. Environment Variables

Create a `.env` file in the `web/` directory with the following variables:

```env
# Sui Network Configuration
VITE_NETWORK=testnet

# Package and Object IDs (replace with actual values after deployment)
VITE_PACKAGE_ID=0x0000000000000000000000000000000000000000000000000000000000000000
VITE_CONFIG_ID=0x0000000000000000000000000000000000000000000000000000000000000000
VITE_GLOBAL_STATE_ID=0x0000000000000000000000000000000000000000000000000000000000000000
```

**Note:** After deploying the Move module, replace the placeholder object IDs with actual values from your deployment.

## 3. Update Object IDs After Deployment

After deploying your Move module:

1. Get the `PACKAGE_ID` from the deployment output
2. Get the `GLOBAL_STATE_ID` (shared object ID) from the deployment
3. Get the `CONFIG_ID` from the GlobalState (or from deployment if created separately)
4. Update your `.env` file with these values

## 4. Run Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173` (or the port Vite assigns).

## 5. Wallet Integration (Next Step)

To enable wallet functionality, you'll need to:

1. Install a wallet adapter:
   ```bash
   npm install @mysten/wallet-adapter-react @mysten/wallet-adapter-wallet-standard
   ```

2. Wrap your app with the wallet provider (update `main.tsx` or `App.tsx`)

3. Update transaction calls to use the wallet adapter's `signAndExecuteTransaction` function

## Troubleshooting

- **Module not found errors**: Run `npm install` again
- **Environment variables not loading**: Make sure `.env` is in the `web/` directory and restart the dev server
- **TypeScript errors**: Run `npm install` to ensure all type definitions are installed

