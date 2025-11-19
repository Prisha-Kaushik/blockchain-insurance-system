# 🏗️ System Architecture

## Overview

This document describes the architecture of the Blockchain-Based Decentralized Insurance Claim System.

## System Components

### 1. Smart Contract Layer (Blockchain)

#### IdentityRegistry.sol
- **Purpose**: Manages Decentralized Identifiers (DIDs) for all participants
- **Key Functions**:
  - `registerPatient(did)` - Register patient with DID
  - `registerProvider(did)` - Register provider with DID
  - `registerInsurer(did)` - Register insurer with DID
  - `getDID(address)` - Retrieve DID for an address
  - `getRole(address)` - Get role of an address

#### PolicyContract.sol
- **Purpose**: Manages insurance policies as Verifiable Credentials
- **Key Functions**:
  - `issuePolicyVC(patientDID, coverageLimit, validTill)` - Issue insurance policy
  - `verifyPolicyVC(patientDID)` - Verify policy validity
  - `updateCoverageBalance(patientDID, spentAmount)` - Update remaining coverage
  - `getPolicy(patientDID)` - Get full policy details

#### ClaimContract.sol
- **Purpose**: Handles the complete claim lifecycle
- **Key Functions**:
  - `submitClaim(patientDID, providerDID, amount, fileHash)` - Submit new claim
  - `reviewClaim(claimId, approve, approvedAmount, rejectionReason)` - Review claim
  - `getClaimStatus(claimId)` - Get claim details
  - `getPatientClaims(patientDID)` - Get all claims for a patient
  - `getProviderClaims(providerDID)` - Get all claims for a provider

### 2. Backend Service Layer

#### DID Service (did-service.js)
- **Technology**: Veramo framework
- **Responsibilities**:
  - Create DIDs for users
  - Issue Verifiable Credentials (Insurance, Provider License)
  - Verify credentials
  - Store and retrieve credentials

#### IPFS Service (ipfs-service.js)
- **Technology**: IPFS HTTP Client
- **Responsibilities**:
  - Upload encrypted medical files
  - Retrieve files by hash
  - Generate gateway URLs
  - Optional file encryption

#### Express API Server (server.js)
- **Endpoints**:
  - `POST /api/did/create` - Create DID
  - `POST /api/did/issue-insurance-credential` - Issue insurance VC
  - `POST /api/did/issue-provider-license` - Issue provider license VC
  - `POST /api/did/verify-credential` - Verify VC
  - `GET /api/did/credentials/:did` - Get credentials for DID
  - `POST /api/ipfs/upload` - Upload file to IPFS
  - `GET /api/ipfs/retrieve/:hash` - Retrieve file from IPFS
  - `GET /api/ipfs/gateway/:hash` - Get gateway URL

### 3. Frontend Application Layer

#### Patient Dashboard
- **Features**:
  - Register as patient
  - View insurance policy
  - View Verifiable Credentials
  - Track claim status
  - View remaining coverage

#### Provider Dashboard
- **Features**:
  - Register as provider
  - Submit new claims
  - Upload medical files to IPFS
  - View submitted claims
  - Track claim status

#### Insurer Dashboard
- **Features**:
  - Register as insurer
  - Issue insurance policies
  - Review pending claims
  - Approve/reject claims
  - View all claims history

## Data Flow

### Claim Submission Flow

```
1. Provider uploads file → IPFS Service
2. IPFS returns hash → Provider Dashboard
3. Provider submits claim → ClaimContract (with hash)
4. ClaimContract emits event → Blockchain
5. Insurer sees pending claim → Insurer Dashboard
6. Insurer retrieves file → IPFS Service (using hash)
7. Insurer verifies VCs → DID Service
8. Insurer reviews claim → ClaimContract
9. ClaimContract updates policy → PolicyContract
10. Patient sees updated status → Patient Dashboard
```

### Policy Issuance Flow

```
1. Insurer issues policy → PolicyContract
2. Insurer creates VC → DID Service
3. VC stored → Veramo database
4. Patient views policy → Patient Dashboard
5. Patient views VC → DID Service API
```

## Security Architecture

### On-Chain Security
- **Role-Based Access Control**: Only authorized roles can perform actions
- **Duplicate Detection**: File hash tracking prevents fraud
- **Coverage Validation**: Claims cannot exceed coverage limits
- **Immutable Audit Trail**: All transactions recorded on blockchain

### Off-Chain Security
- **VC Signature Verification**: Cryptographic verification of credentials
- **File Encryption**: Optional encryption for sensitive medical files
- **IPFS Pinning**: Files pinned to prevent loss
- **API Authentication**: Backend API can be secured with JWT (future enhancement)

## Technology Stack

### Blockchain
- **Network**: Optimism Sepolia Testnet
- **Language**: Solidity 0.8.20
- **Framework**: Hardhat
- **Library**: Ethers.js v6

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **DID/VC**: Veramo v4
- **Storage**: IPFS (Infura or public gateway)
- **Database**: In-memory (can be upgraded to SQLite/PostgreSQL)

### Frontend
- **Framework**: React 18
- **Build Tool**: Vite
- **Web3**: Ethers.js v6
- **Routing**: React Router v6
- **Styling**: CSS3 with modern features

## Deployment Architecture

### Development
```
Local Machine
├── Hardhat Local Node (optional)
├── Backend (localhost:3001)
└── Frontend (localhost:3000)
```

### Production
```
┌─────────────────┐
│   Netlify/Vercel│  ← Frontend
└─────────────────┘
         │
         │ HTTPS
         │
┌─────────────────┐
│ Render/Railway  │  ← Backend API
└─────────────────┘
         │
         ├──────────────┐
         │              │
┌────────▼──────┐  ┌───▼──────────┐
│ Optimism      │  │ IPFS Network │
│ Testnet       │  │ (Infura)     │
└───────────────┘  └──────────────┘
```

## Scalability Considerations

### Current Limitations
- In-memory credential storage (backend)
- No caching layer
- Sequential claim processing
- Single IPFS gateway

### Future Enhancements
- Database persistence (SQLite/PostgreSQL)
- Redis caching layer
- Batch claim processing
- Multiple IPFS gateways
- CDN for frontend assets

## Monitoring & Logging

### Current
- Console logging in backend
- Browser console for frontend
- Hardhat console for contracts

### Recommended for Production
- Application monitoring (Sentry, LogRocket)
- Blockchain explorer integration
- API analytics
- Error tracking
- Performance monitoring

## Integration Points

### External Services
1. **MetaMask**: Wallet connection and transaction signing
2. **Optimism RPC**: Blockchain interaction
3. **IPFS Gateway**: File storage and retrieval
4. **Veramo**: DID/VC management

### Internal Integrations
1. Frontend ↔ Backend API (REST)
2. Frontend ↔ Blockchain (via MetaMask)
3. Backend ↔ Blockchain (via Ethers.js)
4. Backend ↔ IPFS (via HTTP Client)
5. Backend ↔ Veramo (via SDK)

## Error Handling

### Smart Contracts
- Revert with descriptive error messages
- Event emission for failures
- Status tracking for debugging

### Backend
- Try-catch blocks for all async operations
- HTTP status codes
- Error response formatting
- Logging for debugging

### Frontend
- User-friendly error messages
- Loading states
- Transaction status tracking
- Retry mechanisms

---

**Last Updated**: Implementation Date
**Version**: 1.0.0

