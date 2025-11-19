import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ethers } from 'ethers';

const PatientDashboard = ({ account, contracts, apiUrl }) => {
  const [did, setDid] = useState('');
  const [policy, setPolicy] = useState(null);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [insuranceVC, setInsuranceVC] = useState(null);

  useEffect(() => {
    if (account && contracts.identityRegistry) {
      loadPatientData();
    }
  }, [account, contracts]);

  const loadPatientData = async () => {
    try {
      setLoading(true);
      setMessage({ type: '', text: '' });
      
      // Check if contracts are available
      if (!contracts.identityRegistry) {
        setLoading(false);
        return;
      }
      
      // Get DID
      let patientDID;
      try {
        patientDID = await contracts.identityRegistry.getDID(account);
      } catch (error) {
        // Handle network/contract errors
        if (error.code === 'CALL_EXCEPTION' || error.message?.includes('missing revert data')) {
          setMessage({ 
            type: 'error', 
            text: 'Cannot connect to contracts. Please ensure you are connected to the Hardhat Local network (Chain ID: 31337) and that the Hardhat node is running.' 
          });
          setLoading(false);
          return;
        }
        throw error;
      }
      
      // Check if DID exists and is not empty
      if (!patientDID || patientDID === '' || patientDID === '0x') {
        setDid('');
        setLoading(false);
        return; // User not registered yet, this is normal
      }
      
      setDid(patientDID);

        // Get policy
      try {
        const policyData = await contracts.policyContract.getPolicy(patientDID);
        setPolicy({
          coverageLimit: ethers.formatEther(policyData.coverageLimit),
          remainingBalance: ethers.formatEther(policyData.remainingBalance),
          validTill: new Date(Number(policyData.validTill) * 1000).toLocaleDateString(),
          isActive: policyData.isActive,
        });
      } catch (error) {
        console.log('No policy found:', error.message);
        setPolicy(null);
      }

        // Get claims
      try {
        const claimIds = await contracts.claimContract.getPatientClaims(patientDID);
        const claimsData = await Promise.all(
          claimIds.map(async (id) => {
            const claim = await contracts.claimContract.getClaimStatus(id);
            return {
              id: id.toString(),
              amount: ethers.formatEther(claim.amount),
              status: claim.status,
              submittedAt: new Date(Number(claim.submittedAt) * 1000).toLocaleDateString(),
              approvedAmount: claim.approvedAmount ? ethers.formatEther(claim.approvedAmount) : '0',
            };
          })
        );
        setClaims(claimsData);
      } catch (error) {
        console.log('No claims found:', error.message);
        setClaims([]);
      }

      // Get credentials (optional, don't fail if this doesn't work)
      try {
        const response = await axios.get(`${apiUrl}/api/did/credentials/${patientDID}`);
        const credentials = response.data.credentials || [];
        const insuranceCred = credentials.find(c => c.verifiableCredential?.type?.includes('InsuranceCredential'));
        if (insuranceCred) {
          setInsuranceVC(insuranceCred.verifiableCredential);
        }
      } catch (error) {
        console.log('Could not fetch credentials:', error.message);
        // This is optional, so we don't show an error
      }
    } catch (error) {
      console.error('Error loading patient data:', error);
      // Only show error if it's not a "not found" type error
      if (error.message && !error.message.includes('not found') && !error.message.includes('404')) {
        setMessage({ type: 'error', text: error.message || 'Failed to load patient data' });
      }
    } finally {
      setLoading(false);
    }
  };

  const registerAsPatient = async () => {
    try {
      setLoading(true);
      setMessage({ type: '', text: '' });

      // Note: User should have test ETH from Hardhat test accounts
      // If they don't, they need to import a test account

      // Create DID via backend
      const response = await axios.post(`${apiUrl}/api/did/create`, { role: 'patient' });
      const { did: newDID } = response.data;

      // Register on blockchain (gas will be minimal on local network)
      const tx = await contracts.identityRegistry.registerPatient(newDID);
      await tx.wait();

      setDid(newDID);
      setMessage({ type: 'success', text: 'Successfully registered as patient!' });
      loadPatientData();
    } catch (error) {
      console.error('Error registering:', error);
      setMessage({ type: 'error', text: error.message || 'Failed to register' });
    } finally {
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
        <h2>👤 Patient Dashboard</h2>
        {!did && (
          <button className="btn btn-primary" onClick={registerAsPatient} disabled={loading}>
            Register as Patient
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
            <h3>Insurance Policy</h3>
            {policy ? (
              <div className="grid">
                <div className="stat-card">
                  <h4>Coverage Limit</h4>
                  <div className="value">{policy.coverageLimit} ETH</div>
                </div>
                <div className="stat-card">
                  <h4>Remaining Balance</h4>
                  <div className="value">{policy.remainingBalance} ETH</div>
                </div>
                <div className="stat-card">
                  <h4>Valid Until</h4>
                  <div className="value" style={{ fontSize: '20px' }}>{policy.validTill}</div>
                </div>
                <div className="stat-card">
                  <h4>Status</h4>
                  <div className="value" style={{ fontSize: '20px' }}>
                    {policy.isActive ? '✅ Active' : '❌ Inactive'}
                  </div>
                </div>
              </div>
            ) : (
              <div className="card">
                <p>No active policy found. Contact your insurer to issue a policy.</p>
              </div>
            )}
          </div>

          {insuranceVC && (
            <div className="section">
              <div className="card">
                <h3>Verifiable Credential (Insurance)</h3>
                <pre style={{ background: '#f3f4f6', padding: '16px', borderRadius: '8px', overflow: 'auto' }}>
                  {JSON.stringify(insuranceVC, null, 2)}
                </pre>
              </div>
            </div>
          )}

          <div className="section">
            <h3>Your Claims</h3>
            {claims.length > 0 ? (
              <div className="card">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Claim ID</th>
                      <th>Amount</th>
                      <th>Approved Amount</th>
                      <th>Status</th>
                      <th>Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {claims.map((claim) => (
                      <tr key={claim.id}>
                        <td>#{claim.id}</td>
                        <td>{claim.amount} ETH</td>
                        <td>{claim.approvedAmount} ETH</td>
                        <td>{getStatusBadge(claim.status)}</td>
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

export default PatientDashboard;

