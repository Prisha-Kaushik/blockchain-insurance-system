import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ethers } from 'ethers';

const ProviderDashboard = ({ account, contracts, apiUrl }) => {
  const [did, setDid] = useState('');
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [formData, setFormData] = useState({
    patientDID: '',
    amount: '',
    file: null,
  });

  useEffect(() => {
    if (account && contracts.identityRegistry) {
      loadProviderData();
    }
  }, [account, contracts]);

  const loadProviderData = async () => {
    try {
      setLoading(true);
      setMessage({ type: '', text: '' });
      
      // Get DID
      const providerDID = await contracts.identityRegistry.getDID(account);
      
      // Check if DID exists and is not empty
      if (!providerDID || providerDID === '' || providerDID === '0x') {
        setDid('');
        setLoading(false);
        return; // User not registered yet, this is normal
      }
      
      setDid(providerDID);

        // Get claims
      try {
        const claimIds = await contracts.claimContract.getProviderClaims(providerDID);
        const claimsData = await Promise.all(
          claimIds.map(async (id) => {
            const claim = await contracts.claimContract.getClaimStatus(id);
            return {
              id: id.toString(),
              patientDID: claim.patientDID,
              amount: ethers.formatEther(claim.amount),
              status: claim.status,
              submittedAt: new Date(Number(claim.submittedAt) * 1000).toLocaleDateString(),
              fileHash: claim.fileHash,
            };
          })
        );
        setClaims(claimsData);
      } catch (error) {
        console.log('No claims found:', error.message);
        setClaims([]);
      }
    } catch (error) {
      console.error('Error loading provider data:', error);
      // Only show error if it's not a "not found" type error
      if (error.message && !error.message.includes('not found') && !error.message.includes('404')) {
        setMessage({ type: 'error', text: error.message || 'Failed to load provider data' });
      }
    } finally {
      setLoading(false);
    }
  };

  const registerAsProvider = async () => {
    try {
      setLoading(true);
      setMessage({ type: '', text: '' });

      // Create DID via backend
      const response = await axios.post(`${apiUrl}/api/did/create`, { role: 'provider' });
      const { did: newDID } = response.data;

      // Register on blockchain (gas will be minimal on local network)
      const tx = await contracts.identityRegistry.registerProvider(newDID);
      await tx.wait();

      setDid(newDID);
      setMessage({ type: 'success', text: 'Successfully registered as provider!' });
      loadProviderData();
    } catch (error) {
      console.error('Error registering:', error);
      setMessage({ type: 'error', text: error.message || 'Failed to register' });
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setFormData({ ...formData, file });
  };

  const submitClaim = async (e) => {
    e.preventDefault();
    
    if (!formData.patientDID || !formData.amount || !formData.file) {
      setMessage({ type: 'error', text: 'Please fill all fields' });
      return;
    }

    try {
      setLoading(true);
      setMessage({ type: '', text: '' });

      // Read file and convert to base64
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const fileData = event.target.result.split(',')[1]; // Remove data:...;base64, prefix

          // Upload to IPFS
          const ipfsResponse = await axios.post(`${apiUrl}/api/ipfs/upload`, {
            fileData,
          });

          const fileHash = ipfsResponse.data.hash;

          // Submit claim to smart contract (gas will be minimal on local network)
          const amountWei = ethers.parseEther(formData.amount);
          const tx = await contracts.claimContract.submitClaim(
            formData.patientDID,
            did,
            amountWei,
            fileHash
          );

          await tx.wait();

          setMessage({ 
            type: 'success', 
            text: `Claim submitted successfully! Hash: ${fileHash}` 
          });
          
          // Reset form
          setFormData({ patientDID: '', amount: '', file: null });
          document.getElementById('file-input').value = '';
          
          // Reload claims
          loadProviderData();
        } catch (error) {
          console.error('Error submitting claim:', error);
          setMessage({ type: 'error', text: error.message || 'Failed to submit claim' });
        } finally {
          setLoading(false);
        }
      };
      reader.readAsDataURL(formData.file);
    } catch (error) {
      console.error('Error processing file:', error);
      setMessage({ type: 'error', text: 'Failed to process file' });
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      0: { class: 'status-submitted', text: 'Submitted' },
      1: { class: 'status-submitted', text: 'Under Review' },
      2: { class: 'status-approved', text: 'Approved' },
      3: { class: 'status-rejected', text: 'Rejected' },
      4: { class: 'status-paid', text: 'Paid' },
      5: { class: 'status-fraud', text: 'Fraud Detected' },
    };
    const statusInfo = statusMap[status] || { class: '', text: 'Unknown' };
    return <span className={`status-badge ${statusInfo.class}`}>{statusInfo.text}</span>;
  };

  if (loading && !did) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>🏥 Provider Dashboard</h2>
        {!did && (
          <button className="btn btn-primary" onClick={registerAsProvider} disabled={loading}>
            Register as Provider
          </button>
        )}
      </div>

      {message.text && (
        <div className={message.type === 'error' ? 'error' : 'success'}>
          {message.text}
        </div>
      )}

      {did && (
        <>
          <div className="section">
            <div className="card">
              <h3>Your DID</h3>
              <p style={{ wordBreak: 'break-all', fontFamily: 'monospace' }}>{did}</p>
            </div>
          </div>

          <div className="section">
            <h3>Submit New Claim</h3>
            <div className="card">
              <form onSubmit={submitClaim}>
                <label>
                  Patient DID
                  <input
                    type="text"
                    value={formData.patientDID}
                    onChange={(e) => setFormData({ ...formData, patientDID: e.target.value })}
                    placeholder="did:ethr:0x..."
                    required
                  />
                </label>

                <label>
                  Claim Amount (ETH)
                  <input
                    type="number"
                    step="0.001"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="0.5"
                    required
                  />
                </label>

                <label>
                  Medical Bill/File
                  <input
                    id="file-input"
                    type="file"
                    onChange={handleFileChange}
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    required
                  />
                </label>

                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Submitting...' : 'Submit Claim'}
                </button>
              </form>
            </div>
          </div>

          <div className="section">
            <h3>Your Submitted Claims</h3>
            {claims.length > 0 ? (
              <div className="card">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Claim ID</th>
                      <th>Patient DID</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>File Hash</th>
                      <th>Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {claims.map((claim) => (
                      <tr key={claim.id}>
                        <td>#{claim.id}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                          {claim.patientDID.slice(0, 20)}...
                        </td>
                        <td>{claim.amount} ETH</td>
                        <td>{getStatusBadge(claim.status)}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                          {claim.fileHash.slice(0, 20)}...
                        </td>
                        <td>{claim.submittedAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="card">
                <p>No claims submitted yet.</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default ProviderDashboard;

