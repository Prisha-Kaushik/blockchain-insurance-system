import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ethers } from 'ethers';

const InsurerDashboard = ({ account, contracts, apiUrl }) => {
  const [did, setDid] = useState('');
  const [pendingClaims, setPendingClaims] = useState([]);
  const [allClaims, setAllClaims] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [policyForm, setPolicyForm] = useState({
    patientDID: '',
    coverageLimit: '',
    validTill: '',
  });
  const [reviewForm, setReviewForm] = useState({
    claimId: '',
    approve: true,
    approvedAmount: '',
    rejectionReason: '',
  });

  useEffect(() => {
    if (account && contracts.identityRegistry) {
      loadInsurerData();
    }
  }, [account, contracts]);

  const loadInsurerData = async () => {
    try {
      setLoading(true);
      setMessage({ type: '', text: '' });
      
      // Get DID
      const insurerDID = await contracts.identityRegistry.getDID(account);
      
      // Check if DID exists and is not empty
      if (!insurerDID || insurerDID === '' || insurerDID === '0x') {
        setDid('');
        setLoading(false);
        return; // User not registered yet, this is normal
      }
      
      setDid(insurerDID);

      // Load all claims (in production, filter by insurer)
      try {
      const totalClaims = await contracts.claimContract.getTotalClaims();
      const claims = [];
      
      for (let i = 1; i <= totalClaims; i++) {
        try {
          const claim = await contracts.claimContract.getClaimStatus(i);
          claims.push({
            id: i.toString(),
            patientDID: claim.patientDID,
            providerDID: claim.providerDID,
            amount: ethers.formatEther(claim.amount),
            status: claim.status,
            submittedAt: new Date(Number(claim.submittedAt) * 1000).toLocaleDateString(),
            fileHash: claim.fileHash,
            approvedAmount: claim.approvedAmount ? ethers.formatEther(claim.approvedAmount) : '0',
            rejectionReason: claim.rejectionReason,
          });
        } catch (error) {
          // Skip invalid claim IDs
        }
      }

      setAllClaims(claims);
      setPendingClaims(claims.filter(c => c.status === 0 || c.status === 1));
      } catch (error) {
        console.log('No claims found:', error.message);
        setAllClaims([]);
        setPendingClaims([]);
      }
    } catch (error) {
      console.error('Error loading insurer data:', error);
      // Only show error if it's not a "not found" type error
      if (error.message && !error.message.includes('not found') && !error.message.includes('404')) {
        setMessage({ type: 'error', text: error.message || 'Failed to load insurer data' });
      }
    } finally {
      setLoading(false);
    }
  };

  const registerAsInsurer = async () => {
    try {
      setLoading(true);
      setMessage({ type: '', text: '' });

      // Create DID via backend
      const response = await axios.post(`${apiUrl}/api/did/create`, { role: 'insurer' });
      const { did: newDID } = response.data;

      // Register on blockchain (gas will be minimal on local network)
      const tx = await contracts.identityRegistry.registerInsurer(newDID);
      await tx.wait();

      setDid(newDID);
      setMessage({ type: 'success', text: 'Successfully registered as insurer!' });
      loadInsurerData();
    } catch (error) {
      console.error('Error registering:', error);
      setMessage({ type: 'error', text: error.message || 'Failed to register' });
    } finally {
      setLoading(false);
    }
  };

  const issuePolicy = async (e) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      setMessage({ type: '', text: '' });

      const coverageLimitWei = ethers.parseEther(policyForm.coverageLimit);
      const validTillTimestamp = Math.floor(new Date(policyForm.validTill).getTime() / 1000);

      // Issue policy on blockchain (gas will be minimal on local network)
      const tx = await contracts.policyContract.issuePolicyVC(
        policyForm.patientDID,
        coverageLimitWei,
        validTillTimestamp
      );
      await tx.wait();

      // Issue VC via backend
      await axios.post(`${apiUrl}/api/did/issue-insurance-credential`, {
        issuerDID: did,
        patientDID: policyForm.patientDID,
        coverageLimit: policyForm.coverageLimit,
        validTill: policyForm.validTill,
      });

      setMessage({ type: 'success', text: 'Policy issued successfully!' });
      setPolicyForm({ patientDID: '', coverageLimit: '', validTill: '' });
    } catch (error) {
      console.error('Error issuing policy:', error);
      setMessage({ type: 'error', text: error.message || 'Failed to issue policy' });
    } finally {
      setLoading(false);
    }
  };

  const reviewClaim = async (e) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      setMessage({ type: '', text: '' });

      const claimId = BigInt(reviewForm.claimId);
      const approvedAmountWei = reviewForm.approve 
        ? ethers.parseEther(reviewForm.approvedAmount)
        : 0;

      const tx = await contracts.claimContract.reviewClaim(
        claimId,
        reviewForm.approve,
        approvedAmountWei,
        reviewForm.rejectionReason
      );
      await tx.wait();

      setMessage({ 
        type: 'success', 
        text: `Claim ${reviewForm.approve ? 'approved' : 'rejected'} successfully!` 
      });
      setReviewForm({ claimId: '', approve: true, approvedAmount: '', rejectionReason: '' });
      loadInsurerData();
    } catch (error) {
      console.error('Error reviewing claim:', error);
      setMessage({ type: 'error', text: error.message || 'Failed to review claim' });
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
        <h2>🏢 Insurer Dashboard</h2>
        {!did && (
          <button className="btn btn-primary" onClick={registerAsInsurer} disabled={loading}>
            Register as Insurer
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
            <h3>Issue New Policy</h3>
            <div className="card">
              <form onSubmit={issuePolicy}>
                <label>
                  Patient DID
                  <input
                    type="text"
                    value={policyForm.patientDID}
                    onChange={(e) => setPolicyForm({ ...policyForm, patientDID: e.target.value })}
                    placeholder="did:ethr:0x..."
                    required
                  />
                </label>

                <label>
                  Coverage Limit (ETH)
                  <input
                    type="number"
                    step="0.001"
                    value={policyForm.coverageLimit}
                    onChange={(e) => setPolicyForm({ ...policyForm, coverageLimit: e.target.value })}
                    placeholder="10.0"
                    required
                  />
                </label>

                <label>
                  Valid Until
                  <input
                    type="date"
                    value={policyForm.validTill}
                    onChange={(e) => setPolicyForm({ ...policyForm, validTill: e.target.value })}
                    required
                  />
                </label>

                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Issuing...' : 'Issue Policy'}
                </button>
              </form>
            </div>
          </div>

          <div className="section">
            <h3>Review Claims</h3>
            <div className="card">
              <form onSubmit={reviewClaim}>
                <label>
                  Claim ID
                  <input
                    type="number"
                    value={reviewForm.claimId}
                    onChange={(e) => setReviewForm({ ...reviewForm, claimId: e.target.value })}
                    placeholder="1"
                    required
                  />
                </label>

                <label>
                  Action
                  <select
                    value={reviewForm.approve}
                    onChange={(e) => setReviewForm({ 
                      ...reviewForm, 
                      approve: e.target.value === 'true' 
                    })}
                  >
                    <option value="true">Approve</option>
                    <option value="false">Reject</option>
                  </select>
                </label>

                {reviewForm.approve && (
                  <label>
                    Approved Amount (ETH)
                    <input
                      type="number"
                      step="0.001"
                      value={reviewForm.approvedAmount}
                      onChange={(e) => setReviewForm({ ...reviewForm, approvedAmount: e.target.value })}
                      placeholder="0.5"
                      required
                    />
                  </label>
                )}

                {!reviewForm.approve && (
                  <label>
                    Rejection Reason
                    <textarea
                      value={reviewForm.rejectionReason}
                      onChange={(e) => setReviewForm({ ...reviewForm, rejectionReason: e.target.value })}
                      placeholder="Reason for rejection..."
                      required
                    />
                  </label>
                )}

                <button 
                  type="submit" 
                  className={`btn ${reviewForm.approve ? 'btn-success' : 'btn-danger'}`}
                  disabled={loading}
                >
                  {loading ? 'Processing...' : reviewForm.approve ? 'Approve Claim' : 'Reject Claim'}
                </button>
              </form>
            </div>
          </div>

          <div className="section">
            <h3>Pending Claims ({pendingClaims.length})</h3>
            {pendingClaims.length > 0 ? (
              <div className="card">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Claim ID</th>
                      <th>Patient DID</th>
                      <th>Provider DID</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>File Hash</th>
                      <th>Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingClaims.map((claim) => (
                      <tr key={claim.id}>
                        <td>#{claim.id}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                          {claim.patientDID.slice(0, 20)}...
                        </td>
                        <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                          {claim.providerDID.slice(0, 20)}...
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
                <p>No pending claims.</p>
              </div>
            )}
          </div>

          <div className="section">
            <h3>All Claims</h3>
            {allClaims.length > 0 ? (
              <div className="card">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Claim ID</th>
                      <th>Patient DID</th>
                      <th>Amount</th>
                      <th>Approved</th>
                      <th>Status</th>
                      <th>Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allClaims.map((claim) => (
                      <tr key={claim.id}>
                        <td>#{claim.id}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                          {claim.patientDID.slice(0, 20)}...
                        </td>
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
                <p>No claims found.</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default InsurerDashboard;

