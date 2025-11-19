# 🏥 Blockchain-Based Decentralized Insurance Claim System

A complete implementation of a blockchain-based insurance claim system using **Decentralized Identifiers (DIDs)**, **Verifiable Credentials (VCs)**, **IPFS**, and **Smart Contracts** on Optimism Layer-2.

## 📋 Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
- [Workflow](#workflow)
- [Testing](#testing)
- [Deployment](#deployment)
- [API Documentation](#api-documentation)

## ✨ Features

- ✅ **Decentralized Identity (DID)** - Ethereum-based DIDs for all participants
- ✅ **Verifiable Credentials (VC)** - Insurance policies and provider licenses as VCs
- ✅ **IPFS Storage** - Encrypted medical files stored on IPFS
- ✅ **Smart Contracts** - Three main contracts for identity, policies, and claims
- ✅ **Fraud Detection** - Duplicate hash detection and validation checks
- ✅ **Three Dashboards** - Patient, Provider, and Insurer interfaces
- ✅ **Complete Workflow** - End-to-end claim processing lifecycle

## 🏗️ Architecture

```
┌─────────────────┐
│   React Frontend│
│  (3 Dashboards) │
└────────┬────────┘
         │
         ├─────────────────┐
         │                 │
┌────────▼────────┐  ┌─────▼──────┐
│  Backend API    │  │  MetaMask  │
│  (DID/VC/IPFS)  │  │  Wallet    │
└────────┬────────┘  └─────┬──────┘
         │                 │
         │                 │
┌────────▼─────────────────▼────────┐
│      Optimism Testnet             │
│  ┌──────────────────────────────┐ │
│  │  IdentityRegistry.sol        │ │
│  │  PolicyContract.sol          │ │
│  │  ClaimContract.sol           │ │
│  └──────────────────────────────┘ │
└───────────────────────────────────┘
         │
┌────────▼────────┐
│   IPFS Network  │
│  (File Storage) │
└─────────────────┘
```

## 🛠️ Technology Stack

### Smart Contracts
- **Solidity** ^0.8.20
- **Hardhat** - Development framework
- **Optimism Testnet** - Layer-2 blockchain

### Backend
- **Node.js** + **Express**
- **Veramo** - DID/VC framework
- **IPFS** - Decentralized file storage
- **Ethers.js** - Blockchain interaction

### Frontend
- **React** 18
- **Vite** - Build tool
- **Ethers.js** - Web3 integration
- **React Router** - Navigation

## 📁 Project Structure

```
blockchain-insurance-system/
├── contracts/
│   ├── IdentityRegistry.sol      # DID management
│   ├── PolicyContract.sol        # Insurance policy VCs
│   └── ClaimContract.sol         # Claim lifecycle
├── scripts/
│   ├── deploy.js                 # Deployment script
│   └── extract-abis.js           # ABI extraction
├── test/
│   ├── IdentityRegistry.test.js
│   └── ClaimContract.test.js
├── backend/
│   ├── server.js                 # Express API server
│   ├── did-service.js            # DID/VC management
│   ├── ipfs-service.js           # IPFS integration
│   └── veramo-setup.js           # Veramo configuration
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── PatientDashboard.jsx
│   │   │   ├── ProviderDashboard.jsx
│   │   │   └── InsurerDashboard.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── deployments/                  # Deployment addresses
├── hardhat.config.js
└── package.json
```

## 🚀 Installation

### Prerequisites

- Node.js >= 18
- npm or yarn
- MetaMask browser extension
- Git

### Steps

1. **Clone the repository**
```bash
git clone <repository-url>
cd blockchain-insurance-system
```

2. **Install root dependencies**
```bash
npm install
```

3. **Install backend dependencies**
```bash
cd backend
npm install
cd ..
```

4. **Install frontend dependencies**
```bash
cd frontend
npm install
cd ..
```

5. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

## ⚙️ Configuration

Create a `.env` file in the root directory:

```env
# Blockchain Network
PRIVATE_KEY=your_private_key_here
OPTIMISM_RPC_URL=https://sepolia.optimism.io

# IPFS Configuration
IPFS_API_URL=https://ipfs.infura.io:5001
IPFS_PROJECT_ID=your_infura_project_id
IPFS_PROJECT_SECRET=your_infura_project_secret

# Backend Server
PORT=3001
NODE_ENV=development
```

Create a `.env` file in the `frontend` directory:

```env
REACT_APP_API_URL=http://localhost:3001
REACT_APP_IDENTITY_REGISTRY=<deployed_address>
REACT_APP_POLICY_CONTRACT=<deployed_address>
REACT_APP_CLAIM_CONTRACT=<deployed_address>
```

## 📖 Usage

### 1. Compile Smart Contracts

```bash
npm run compile
```

### 2. Extract ABIs for Frontend

```bash
node scripts/extract-abis.js
```

### 3. Start Local Blockchain (Optional)

```bash
npm run node
```

### 4. Deploy Contracts

**Local:**
```bash
npm run deploy:local
```

**Optimism Testnet:**
```bash
npm run deploy:optimism
```

Save the deployed contract addresses to `frontend/.env`

### 5. Start Backend Server

```bash
npm run backend
# or
cd backend && npm start
```

Backend runs on `http://localhost:3001`

### 6. Start Frontend

```bash
npm run frontend
# or
cd frontend && npm start
```

Frontend runs on `http://localhost:3000`

## 🔄 Workflow

### Step 1: Registration & Policy Issuance
1. **Patient** registers DID via Patient Dashboard
2. **Provider** registers DID via Provider Dashboard
3. **Insurer** registers DID via Insurer Dashboard
4. **Insurer** issues Insurance Policy VC to Patient

### Step 2: Treatment & Bill Generation
1. Provider treats patient
2. Provider generates medical bill/document

### Step 3: Claim Submission
1. Provider uploads encrypted bill to IPFS
2. Provider receives IPFS hash
3. Provider submits claim via `submitClaim()` with:
   - Patient DID
   - Provider DID
   - Claim amount
   - IPFS file hash

### Step 4: Claim Review
1. Insurer fetches pending claims
2. Insurer retrieves file from IPFS using hash
3. Insurer verifies:
   - Provider's License VC
   - Patient's Insurance VC
   - File hash matches
   - Coverage limit sufficient
   - No duplicate hash (fraud check)

### Step 5: Approval & Payment
1. Insurer approves/rejects claim via `reviewClaim()`
2. If approved:
   - Policy balance updated
   - Payment processed
   - Status set to "Paid"

### Step 6: Settlement
1. Patient views claim status
2. All parties can view transaction history on blockchain

## 🧪 Testing

Run tests:

```bash
npm test
```

Run specific test file:

```bash
npx hardhat test test/IdentityRegistry.test.js
```

## 🚢 Deployment

### Smart Contracts

Deploy to Optimism Testnet:

```bash
npm run deploy:optimism
```

### Backend

Deploy to **Render.com** or **Railway.app**:

1. Connect your GitHub repository
2. Set environment variables
3. Deploy

### Frontend

Deploy to **Netlify** or **Vercel**:

1. Connect your GitHub repository
2. Set build command: `cd frontend && npm install && npm run build`
3. Set publish directory: `frontend/dist`
4. Set environment variables
5. Deploy

## 📡 API Documentation

### DID Endpoints

- `POST /api/did/create` - Create a new DID
- `POST /api/did/issue-insurance-credential` - Issue insurance VC
- `POST /api/did/issue-provider-license` - Issue provider license VC
- `POST /api/did/verify-credential` - Verify a VC
- `GET /api/did/credentials/:did` - Get credentials for a DID

### IPFS Endpoints

- `POST /api/ipfs/upload` - Upload file to IPFS
- `GET /api/ipfs/retrieve/:hash` - Retrieve file from IPFS
- `GET /api/ipfs/gateway/:hash` - Get IPFS gateway URL

## 🔒 Security Features

- ✅ Duplicate file hash detection
- ✅ VC signature verification
- ✅ Coverage limit validation
- ✅ Role-based access control
- ✅ Encrypted file storage on IPFS

## 📝 Smart Contract Functions

### IdentityRegistry
- `registerPatient(did)`
- `registerProvider(did)`
- `registerInsurer(did)`
- `getDID(address)`
- `getRole(address)`

### PolicyContract
- `issuePolicyVC(patientDID, coverageLimit, validTill)`
- `verifyPolicyVC(patientDID)`
- `updateCoverageBalance(patientDID, spentAmount)`
- `getPolicy(patientDID)`

### ClaimContract
- `submitClaim(patientDID, providerDID, amount, fileHash)`
- `reviewClaim(claimId, approve, approvedAmount, rejectionReason)`
- `getClaimStatus(claimId)`
- `getPatientClaims(patientDID)`
- `getProviderClaims(providerDID)`

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📄 License

MIT License

## 👥 Authors

Your Name/Team

## 🙏 Acknowledgments

- Veramo framework
- IPFS community
- Optimism team
- Hardhat team

---

**Note:** This is a prototype implementation for educational purposes. For production use, additional security audits and optimizations are recommended.

