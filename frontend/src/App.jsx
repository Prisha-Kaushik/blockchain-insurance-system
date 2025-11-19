import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import { ethers } from 'ethers';
import PatientDashboard from './components/PatientDashboard';
import ProviderDashboard from './components/ProviderDashboard';
import InsurerDashboard from './components/InsurerDashboard';
import './App.css';

// Contract ABIs - will be populated after compilation
// Import ABIs (will be empty arrays until contracts are compiled and ABIs extracted)
import IdentityRegistryABI from './abis/IdentityRegistry.json';
import PolicyContractABI from './abis/PolicyContract.json';
import ClaimContractABI from './abis/ClaimContract.json';

const CONTRACT_ADDRESSES = {
  IdentityRegistry: import.meta.env.VITE_IDENTITY_REGISTRY || '',
  PolicyContract: import.meta.env.VITE_POLICY_CONTRACT || '',
  ClaimContract: import.meta.env.VITE_CLAIM_CONTRACT || '',
};

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const HARDHAT_CHAIN_ID = '0x7a69'; // 31337 in hex (Hardhat default)
const HARDHAT_NETWORK = {
  chainId: HARDHAT_CHAIN_ID,
  chainName: 'Hardhat Local',
  nativeCurrency: {
    name: 'Ether',
    symbol: 'ETH',
    decimals: 18,
  },
  rpcUrls: ['http://127.0.0.1:8545'],
  blockExplorerUrls: [],
};

// Helper function to get transaction options for local network (free gas)
const getTxOptions = (provider) => {
  // For local Hardhat network, set gas price to 0
  return {
    gasPrice: 0,
    gasLimit: 5000000, // High gas limit for local network
  };
};

function App() {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [contracts, setContracts] = useState({});
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(false);
  const [networkError, setNetworkError] = useState('');

  // Switch to Hardhat network
  const switchToHardhatNetwork = async () => {
    try {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [HARDHAT_NETWORK],
      });
    } catch (addError) {
      // If network already exists, try to switch
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: HARDHAT_CHAIN_ID }],
        });
      } catch (switchError) {
        console.error('Error switching network:', switchError);
        throw switchError;
      }
    }
  };

  // Check and switch to correct network
  const ensureCorrectNetwork = async () => {
    if (!window.ethereum) return false;
    
    try {
      const chainId = await window.ethereum.request({ method: 'eth_chainId' });
      if (chainId !== HARDHAT_CHAIN_ID) {
        setNetworkError('Please switch to Hardhat Local network (Chain ID: 31337)');
        await switchToHardhatNetwork();
        setNetworkError('');
        return true;
      }
      setNetworkError('');
      return true;
    } catch (error) {
      console.error('Network error:', error);
      setNetworkError('Failed to switch network. Please manually switch to Hardhat Local network.');
      return false;
    }
  };

  // Connect to MetaMask
  const connectWallet = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        setLoading(true);
        setNetworkError('');
        
        // Ensure correct network
        await ensureCorrectNetwork();
        
        const provider = new ethers.BrowserProvider(window.ethereum);
        await provider.send('eth_requestAccounts', []);
        const signer = await provider.getSigner();
        const address = await signer.getAddress();

        // Verify network again after connection
        const network = await provider.getNetwork();
        if (network.chainId !== 31337n) {
          setNetworkError('Wrong network! Please switch to Hardhat Local (Chain ID: 31337)');
          setLoading(false);
          return;
        }

        setProvider(provider);
        setAccount(address);

        // Initialize contracts only if addresses are provided
        if (CONTRACT_ADDRESSES.IdentityRegistry && 
            CONTRACT_ADDRESSES.PolicyContract && 
            CONTRACT_ADDRESSES.ClaimContract &&
            IdentityRegistryABI.length > 0) {
          try {
            const identityRegistry = new ethers.Contract(
              CONTRACT_ADDRESSES.IdentityRegistry,
              IdentityRegistryABI,
              signer
            );

            const policyContract = new ethers.Contract(
              CONTRACT_ADDRESSES.PolicyContract,
              PolicyContractABI,
              signer
            );

            const claimContract = new ethers.Contract(
              CONTRACT_ADDRESSES.ClaimContract,
              ClaimContractABI,
              signer
            );

            setContracts({
              identityRegistry,
              policyContract,
              claimContract,
            });

            // Get user role
            try {
              const role = await identityRegistry.getRole(address);
              setUserRole(role);
            } catch (error) {
              console.log('User not registered yet or contracts not deployed');
            }
          } catch (error) {
            console.error('Error initializing contracts:', error);
            console.log('Contracts not deployed yet. Please deploy contracts first.');
          }
        } else {
          console.warn('Contract addresses not configured. Please set them in .env file after deployment.');
        }
      } catch (error) {
        console.error('Error connecting wallet:', error);
        alert('Failed to connect wallet. Please install MetaMask.');
      } finally {
        setLoading(false);
      }
    } else {
      alert('Please install MetaMask to use this application.');
    }
  };

  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length > 0) {
          connectWallet();
        } else {
          setAccount(null);
          setProvider(null);
          setContracts({});
          setUserRole(null);
        }
      });

      window.ethereum.on('chainChanged', (chainId) => {
        // Reload page when network changes
        window.location.reload();
      });
    }
  }, []);

  return (
    <Router>
      <div className="App">
        <nav className="navbar">
          <div className="container">
            <h1>🏥 Blockchain Insurance Claim System</h1>
            <div className="nav-links">
              <Link to="/patient">Patient</Link>
              <Link to="/provider">Provider</Link>
              <Link to="/insurer">Insurer</Link>
              <span style={{ 
                background: '#ffc107', 
                color: '#000', 
                padding: '4px 8px', 
                borderRadius: '4px', 
                fontSize: '12px',
                fontWeight: 'bold',
                marginRight: '10px'
              }}>
                🧪 TEST ENV
              </span>
              {account ? (
                <span className="account">{account.slice(0, 6)}...{account.slice(-4)}</span>
              ) : (
                <button className="btn btn-primary" onClick={connectWallet} disabled={loading}>
                  {loading ? 'Connecting...' : 'Connect Wallet'}
                </button>
              )}
            </div>
          </div>
        </nav>

        <div className="container">
          {networkError && (
            <div className="card" style={{ background: '#f8d7da', color: '#721c24', padding: '15px', borderRadius: '8px', margin: '20px 0' }}>
              <strong>⚠️ Network Error:</strong> {networkError}
              <div style={{ marginTop: '10px', fontSize: '14px' }}>
                <p>To connect to Hardhat Local network:</p>
                <ol style={{ textAlign: 'left', display: 'inline-block' }}>
                  <li>Open MetaMask</li>
                  <li>Click the network dropdown (top of MetaMask)</li>
                  <li>Select "Add Network" or "Add a network manually"</li>
                  <li>Enter these details:
                    <ul>
                      <li>Network Name: <strong>Hardhat Local</strong></li>
                      <li>RPC URL: <strong>http://127.0.0.1:8545</strong></li>
                      <li>Chain ID: <strong>31337</strong></li>
                      <li>Currency Symbol: <strong>ETH</strong></li>
                    </ul>
                  </li>
                </ol>
              </div>
            </div>
          )}
          {!account ? (
            <div className="card" style={{ textAlign: 'center', marginTop: '50px' }}>
              <h2>Welcome to Blockchain Insurance Claim System</h2>
              <div style={{ 
                background: '#d1ecf1', 
                border: '1px solid #bee5eb', 
                padding: '15px', 
                borderRadius: '8px', 
                margin: '20px 0',
                color: '#0c5460'
              }}>
                <strong>🧪 TEST ENVIRONMENT</strong>
                <p style={{ margin: '10px 0 0 0', fontSize: '14px' }}>
                  This is a <strong>local test environment</strong> using <strong>TEST ETH only</strong> (not real ETH).
                  <br />All transactions are free and use test tokens. No real money is involved.
                </p>
              </div>
              <p>Please connect your MetaMask wallet to continue</p>
              <p style={{ fontSize: '14px', color: '#666', marginTop: '10px' }}>
                Make sure you're connected to <strong>Hardhat Local</strong> network (Chain ID: 31337)
              </p>
              <div style={{ 
                background: '#fff3cd', 
                border: '1px solid #ffc107', 
                padding: '15px', 
                borderRadius: '8px', 
                margin: '20px 0',
                textAlign: 'left',
                fontSize: '14px'
              }}>
                <strong>💡 Need Test Accounts?</strong>
                <p style={{ margin: '10px 0 0 0' }}>
                  The Hardhat node provides test accounts with 10,000 test ETH each.
                  <br />Check the terminal where <code>npx hardhat node</code> is running to see the account addresses and private keys.
                  <br />You can import these private keys into MetaMask to use test accounts.
                </p>
              </div>
              <div style={{ 
                background: '#f8d7da', 
                border: '2px solid #dc3545', 
                padding: '20px', 
                borderRadius: '8px', 
                margin: '20px 0',
                fontSize: '14px',
                color: '#721c24'
              }}>
                <strong>⚠️ "Insufficient funds" Error? Import a Test Account!</strong>
                <p style={{ margin: '15px 0 0 0', lineHeight: '1.6' }}>
                  Your current MetaMask account has no test ETH. You need to import a test account.
                  <br /><br />
                  <strong>Quick Fix (2 minutes):</strong>
                  <ol style={{ margin: '10px 0', paddingLeft: '20px', textAlign: 'left' }}>
                    <li>In MetaMask: Click account icon (top right) → "Import Account"</li>
                    <li>Select "Private Key" tab</li>
                    <li>Paste this private key:
                      <br /><code style={{ background: '#fff', padding: '2px 6px', borderRadius: '3px', fontSize: '12px' }}>
                        0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
                      </code>
                    </li>
                    <li>Click "Import" - You now have 10,000 FREE test ETH!</li>
                    <li>Switch to this new account and try again</li>
                  </ol>
                  <strong style={{ color: '#28a745' }}>✅ This account has 10,000 test ETH - more than enough!</strong>
                  <br /><strong style={{ color: '#856404' }}>💰 Remember: Test ETH is FREE - no real money involved!</strong>
                </p>
              </div>
              {(!CONTRACT_ADDRESSES.IdentityRegistry || !CONTRACT_ADDRESSES.PolicyContract || !CONTRACT_ADDRESSES.ClaimContract) && (
                <div style={{ background: '#fff3cd', padding: '15px', borderRadius: '8px', margin: '20px 0', color: '#856404' }}>
                  <strong>⚠️ Note:</strong> Contract addresses not configured. Please deploy contracts and add addresses to <code>.env</code> file.
                </div>
              )}
              <button className="btn btn-primary" onClick={connectWallet} disabled={loading}>
                {loading ? 'Connecting...' : 'Connect MetaMask'}
              </button>
            </div>
          ) : (
            <Routes>
              <Route
                path="/patient"
                element={<PatientDashboard account={account} contracts={contracts} apiUrl={API_BASE_URL} />}
              />
              <Route
                path="/provider"
                element={<ProviderDashboard account={account} contracts={contracts} apiUrl={API_BASE_URL} />}
              />
              <Route
                path="/insurer"
                element={<InsurerDashboard account={account} contracts={contracts} apiUrl={API_BASE_URL} />}
              />
              <Route path="/" element={<Navigate to="/patient" />} />
            </Routes>
          )}
        </div>
      </div>
    </Router>
  );
}

export default App;

