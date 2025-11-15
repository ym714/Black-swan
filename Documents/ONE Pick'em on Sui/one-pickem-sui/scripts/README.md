# Admin Scripts for ONE Pick'em

This directory contains admin scripts to operate the ONE Pick'em prediction system.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file in the `scripts/` directory:
```env
NETWORK=testnet
PACKAGE_ID=0x...
ADMIN_SECRET_KEY=0x...  # Your admin private key (hex or JSON array)
ADMIN_CAP_ID=0x...      # AdminCap object ID
GLOBAL_STATE_ID=0x...   # GlobalState shared object ID
```

## Available Scripts

### 1. Initialize Module
```bash
npm run init
```
Calls the on-chain `init` function and prints out created object IDs (Config, Event, FanRegistry).

**Note:** In Sui, `init` is typically called automatically during module deployment. This script helps you find the created object IDs.

### 2. Create Winner Markets
```bash
npm run create:winner
```
Reads `config/markets.winner.json` and creates winner markets (fight predictions).

**Config format:**
```json
[
  {
    "event_id": 1,
    "fighter1": "Fighter A",
    "fighter2": "Fighter B",
    "description": "Main Event - Winner"
  }
]
```

### 3. Create Crystal Markets
```bash
npm run create:crystal
```
Reads `config/markets.crystal.json` and creates crystal markets (question-based predictions).

**Config format:**
```json
[
  {
    "event_id": 1,
    "question": "How many finishes will there be?",
    "options": ["0-1", "2-3", "4-5", "6+"]
  }
]
```

### 4. Resolve Markets
```bash
npm run resolve [resolve.json]
```
Resolves markets with correct answers. Defaults to `config/resolve.json` if no file specified.

**Config format:**
```json
[
  {
    "market_id": "0x...",
    "correct_index": 1
  }
]
```

### 5. Score Picks
```bash
npm run score [event_id]
```
Scores picks for an event. Defaults to event_id = 1.

**Scoring Policy:**
- Only scores picks for resolved markets
- Only scores picks that haven't been scored yet (`pick.scored === false`)
- If multiple picks exist for the same `(owner, market)`, only scores the earliest one
- Matches `event_id` between market and the event being scored

**Note:** This script requires an indexer to query all UserPick objects. Currently, it demonstrates the scoring logic but needs integration with an indexer for production use.

### 6. Run Tests
```bash
npm run test
```
Runs unit tests for:
- JSON validation of market configs
- Transaction building logic
- Scoring policy

## File Structure

```
scripts/
├── src/
│   ├── init/
│   │   ├── runInit.ts
│   │   ├── createWinnerMarkets.ts
│   │   └── createCrystalMarkets.ts
│   ├── resolve/
│   │   └── resolveMarkets.ts
│   ├── scoring/
│   │   └── scorePicks.ts
│   ├── client/
│   │   └── index.ts
│   ├── config/
│   │   └── config.ts
│   └── __tests__/
│       ├── marketConfig.test.ts
│       ├── transactionBuilding.test.ts
│       └── scoringPolicy.test.ts
└── package.json
```

## Notes

1. **Market Metadata**: The current Move `Market` struct only stores `event_id`, `resolved`, and `correct_answer`. Fighter names, questions, and options are stored in JSON config files. To store this on-chain, you would need to extend the Move struct.

2. **Indexer Requirement**: The `scorePicks.ts` script needs an indexer to query all UserPick objects. For production, integrate with a Sui indexer service.

3. **Transaction Signing**: All scripts use the `ADMIN_SECRET_KEY` from environment variables to sign transactions. Keep this secure!

4. **Error Handling**: Scripts include error handling and will exit with code 1 on failure.

## Example Workflow

1. Deploy Move module and get object IDs
2. Set up `.env` with object IDs
3. Create markets: `npm run create:winner && npm run create:crystal`
4. Wait for users to make picks
5. Resolve markets: `npm run resolve`
6. Score picks: `npm run score 1`

