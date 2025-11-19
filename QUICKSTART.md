# 🚀 Quick Start Guide

Get your Blockchain Insurance Claim System up and running in minutes!

## Prerequisites

- Node.js 18+ installed
- MetaMask browser extension
- An Optimism Sepolia testnet account with some ETH (get from [faucet](https://faucet.optimism.io/))

## Step-by-Step Setup

### 1. Install Dependencies

```bash
# Root dependencies
npm install

# Backend dependencies
cd backend && npm install && cd ..

# Frontend dependencies
cd frontend && npm install && cd ..
```

### 2. Configure Environment

**Root `.env` file:**
```env
PRIVATE_KEY=your_private_key_here
OPTIMISM_RPC_URL=https://sepolia.optimism.io
IPFS_API_URL=https://ipfs.infura.io:5001
IPFS_PROJECT_ID=your_infura_project_id
IPFS_PROJECT_SECRET=your_infura_project_secret
PORT=3001
```

**Frontend `.env` file:**
```env
REACT_APP_API_URL=http://localhost:3001
REACT_APP_IDENTITY_REGISTRY=
REACT_APP_POLICY_CONTRACT=
REACT_APP_CLAIM_CONTRACT=
```

### 3. Compile Contracts

```bash
npm run compile
```

### 4. Extract ABIs

```bash
node scripts/extract-abis.js
```

### 5. Deploy Contracts

**Option A: Local Hardhat Network**
```bash
# Terminal 1: Start local node
npm run node

# Terminal 2: Deploy
npm run deploy:local
```

**Option B: Optimism Testnet**
```bash
npm run deploy:optimism
```

**Save the deployed addresses** to `frontend/.env`:
- `REACT_APP_IDENTITY_REGISTRY`
- `REACT_APP_POLICY_CONTRACT`
- `REACT_APP_CLAIM_CONTRACT`

### 6. Start Backend

```bash
npm run backend
# Backend runs on http://localhost:3001
```

### 7. Start Frontend

```bash
npm run frontend
# Frontend runs on http://localhost:3000
```

## 🎯 Testing the System

### 1. Register as Patient
1. Open http://localhost:3000
2. Click "Connect Wallet" (MetaMask)
3. Go to Patient Dashboard
4. Click "Register as Patient"
5. Copy your DID (you'll need it)

### 2. Register as Provider
1. Switch to Provider Dashboard
2. Click "Register as Provider"
3. Copy your DID

### 3. Register as Insurer
1. Switch to Insurer Dashboard
2. Click "Register as Insurer"
3. Copy your DID

### 4. Issue Policy (Insurer)
1. In Insurer Dashboard, fill "Issue New Policy" form:
   - Patient DID: (from step 1)
   - Coverage Limit: 10.0 ETH
   - Valid Until: (future date)
2. Click "Issue Policy"

### 5. Submit Claim (Provider)
1. Switch to Provider Dashboard
2. Fill "Submit New Claim" form:
   - Patient DID: (from step 1)
   - Claim Amount: 2.0 ETH
   - Medical Bill/File: (upload any file)
3. Click "Submit Claim"
4. Note the IPFS hash

### 6. Review Claim (Insurer)
1. Switch to Insurer Dashboard
2. See pending claim in "Pending Claims" table
3. Fill "Review Claims" form:
   - Claim ID: 1
   - Action: Approve
   - Approved Amount: 2.0 ETH
4. Click "Approve Claim"

### 7. View Results (Patient)
1. Switch to Patient Dashboard
2. See:
   - Your policy details
   - Claim status (Paid)
   - Updated remaining balance

## 🐛 Troubleshooting

### MetaMask Connection Issues
- Ensure MetaMask is installed and unlocked
- Switch to Optimism Sepolia network
- Check if you have testnet ETH

### Contract Deployment Fails
- Check your `PRIVATE_KEY` in `.env`
- Ensure you have testnet ETH for gas
- Verify RPC URL is correct

### Backend Errors
- Check if port 3001 is available
- Verify IPFS credentials (or use public gateway)
- Check Veramo database permissions

### Frontend Errors
- Ensure backend is running
- Check contract addresses in `frontend/.env`
- Verify ABIs are extracted (run `node scripts/extract-abis.js`)

## 📚 Next Steps

- Read the full [README.md](README.md) for detailed documentation
- Check [test files](test/) for usage examples
- Review smart contract code in [contracts/](contracts/)

## 🆘 Need Help?

- Check the [README.md](README.md) for detailed API documentation
- Review contract code comments
- Check browser console for errors

---

**Happy Building! 🎉**

