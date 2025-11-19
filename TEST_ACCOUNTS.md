# 🧪 Test Environment Guide

## This is a TEST Environment

**Important:** You are using a **local test environment** with **TEST ETH only**. No real cryptocurrency is involved.

## Test Accounts from Hardhat

When you run `npx hardhat node`, Hardhat automatically creates 20 test accounts, each with **10,000 test ETH**.

### How to Get Test Accounts

1. **Check the Hardhat Node Terminal**
   - Look at the terminal where you ran `npx hardhat node`
   - You'll see output like this:

   ```
   Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (10000 ETH)
   Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
   
   Account #1: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 (10000 ETH)
   Private Key: 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
   
   ... and so on
   ```

2. **Import into MetaMask**
   - Open MetaMask
   - Click the account icon (top right)
   - Select "Import Account"
   - Paste one of the private keys from the Hardhat output
   - Click "Import"

3. **Switch to Hardhat Local Network**
   - In MetaMask, click the network dropdown
   - Select "Hardhat Local" (or add it if not present)
   - Network details:
     - **Network Name:** Hardhat Local
     - **RPC URL:** http://127.0.0.1:8545
     - **Chain ID:** 31337
     - **Currency Symbol:** ETH

## Default Test Accounts

Here are the first few test accounts (these are standard Hardhat accounts):

### Account #0 (Deployer)
- **Address:** `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`
- **Private Key:** `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`
- **Balance:** 10,000 test ETH

### Account #1
- **Address:** `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`
- **Private Key:** `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d`
- **Balance:** 10,000 test ETH

### Account #2
- **Address:** `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC`
- **Private Key:** `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a`
- **Balance:** 10,000 test ETH

## Using Multiple Test Accounts

You can use different accounts for different roles:
- **Account #0:** Use as Insurer (to issue policies)
- **Account #1:** Use as Patient
- **Account #2:** Use as Provider (to submit claims)

## Important Notes

✅ **All ETH is TEST ETH** - No real money involved
✅ **Transactions are instant** - No waiting for confirmations
✅ **Free to use** - No gas fees (or very minimal)
✅ **Reset anytime** - Restart Hardhat node to reset state
✅ **Safe to experiment** - Nothing affects real networks

## Network Information

- **Network Name:** Hardhat Local
- **Chain ID:** 31337
- **RPC URL:** http://127.0.0.1:8545
- **Block Explorer:** None (local network)
- **Currency:** Test ETH

## Troubleshooting

**Problem:** MetaMask shows "Insufficient funds"
- **Solution:** Make sure you're using a test account with test ETH from Hardhat

**Problem:** Can't connect to network
- **Solution:** Ensure Hardhat node is running on port 8545

**Problem:** Transactions failing
- **Solution:** Check that you're on the Hardhat Local network (Chain ID: 31337)

---

**Remember:** This is a development/test environment. Never use these private keys on mainnet or any real network!


