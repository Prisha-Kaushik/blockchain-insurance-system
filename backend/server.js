const express = require('express');
const cors = require('cors');
const DIDService = require('./did-service');
const IPFSService = require('./ipfs-service');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

const didService = new DIDService();
const ipfsService = new IPFSService();

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'Insurance Claim System Backend' });
});

// ========== DID Endpoints ==========

/**
 * POST /api/did/create
 * Create a new DID for a user
 * Body: { role: 'patient' | 'provider' | 'insurer' }
 */
app.post('/api/did/create', async (req, res) => {
  try {
    const { role } = req.body;
    if (!['patient', 'provider', 'insurer'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const result = await didService.createDID(role);
    res.json(result);
  } catch (error) {
    console.error('Error creating DID:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/did/issue-insurance-credential
 * Issue an insurance credential VC
 * Body: { issuerDID, patientDID, coverageLimit, validTill }
 */
app.post('/api/did/issue-insurance-credential', async (req, res) => {
  try {
    const { issuerDID, patientDID, coverageLimit, validTill } = req.body;
    
    if (!issuerDID || !patientDID || !coverageLimit || !validTill) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const credential = await didService.issueInsuranceCredential(
      issuerDID,
      patientDID,
      coverageLimit,
      validTill
    );
    
    res.json({ credential });
  } catch (error) {
    console.error('Error issuing credential:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/did/issue-provider-license
 * Issue a provider license credential VC
 * Body: { issuerDID, providerDID, licenseNo }
 */
app.post('/api/did/issue-provider-license', async (req, res) => {
  try {
    const { issuerDID, providerDID, licenseNo } = req.body;
    
    if (!issuerDID || !providerDID || !licenseNo) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const credential = await didService.issueProviderLicenseCredential(
      issuerDID,
      providerDID,
      licenseNo
    );
    
    res.json({ credential });
  } catch (error) {
    console.error('Error issuing license:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/did/verify-credential
 * Verify a verifiable credential
 * Body: { credential }
 */
app.post('/api/did/verify-credential', async (req, res) => {
  try {
    const { credential } = req.body;
    
    if (!credential) {
      return res.status(400).json({ error: 'Credential required' });
    }

    const verified = await didService.verifyCredential(credential);
    res.json({ verified });
  } catch (error) {
    console.error('Error verifying credential:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/did/credentials/:did
 * Get all credentials for a DID
 */
app.get('/api/did/credentials/:did', async (req, res) => {
  try {
    const { did } = req.params;
    const credentials = await didService.getCredentialsForDID(did);
    res.json({ credentials });
  } catch (error) {
    console.error('Error getting credentials:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========== IPFS Endpoints ==========

/**
 * POST /api/ipfs/upload
 * Upload a file to IPFS
 * Body: { fileData: base64 string, encryptionKey?: string }
 */
app.post('/api/ipfs/upload', async (req, res) => {
  try {
    const { fileData, encryptionKey } = req.body;
    
    if (!fileData) {
      return res.status(400).json({ error: 'File data required' });
    }

    // Convert base64 to buffer
    const buffer = Buffer.from(fileData, 'base64');
    const result = await ipfsService.uploadFile(buffer, encryptionKey);
    
    res.json({
      hash: result.hash,
      size: result.size,
      gatewayURL: ipfsService.getGatewayURL(result.hash),
    });
  } catch (error) {
    console.error('Error uploading to IPFS:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/ipfs/retrieve/:hash
 * Retrieve a file from IPFS
 */
app.get('/api/ipfs/retrieve/:hash', async (req, res) => {
  try {
    const { hash } = req.params;
    const data = await ipfsService.retrieveFile(hash);
    
    // Return as base64
    res.json({
      data: data.toString('base64'),
      hash: hash,
    });
  } catch (error) {
    console.error('Error retrieving from IPFS:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/ipfs/gateway/:hash
 * Get IPFS gateway URL for a hash
 */
app.get('/api/ipfs/gateway/:hash', (req, res) => {
  const { hash } = req.params;
  res.json({ gatewayURL: ipfsService.getGatewayURL(hash) });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log(`🚀 Backend server running on http://localhost:${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/health`);
});

module.exports = app;

