const { createVeramoAgent } = require('./veramo-setup');
require('dotenv').config();

class DIDService {
  constructor() {
    const rpcUrl = process.env.OPTIMISM_RPC_URL || 'https://sepolia.optimism.io';
    this.agent = createVeramoAgent(rpcUrl, 'optimism');
  }

  /**
   * Create a new DID for a user
   * @param {string} role - 'patient', 'provider', or 'insurer'
   * @returns {Promise<{did: string, privateKey: string}>}
   */
  async createDID(role) {
    try {
      const identifier = await this.agent.didManagerCreate({
        provider: 'did:ethr',
        alias: `${role}-${Date.now()}`,
      });

      return {
        did: identifier.did,
        privateKey: identifier.keys[0].privateKeyHex,
        address: identifier.keys[0].publicKeyHex,
      };
    } catch (error) {
      console.error('Error creating DID:', error);
      throw error;
    }
  }

  /**
   * Issue an Insurance Credential VC
   * @param {string} issuerDID - DID of the insurer
   * @param {string} patientDID - DID of the patient
   * @param {number} coverageLimit - Coverage limit amount
   * @param {string} validTill - Expiry date (ISO string)
   * @returns {Promise<object>} Verifiable Credential
   */
  async issueInsuranceCredential(issuerDID, patientDID, coverageLimit, validTill) {
    try {
      const credential = await this.agent.createVerifiableCredential({
        credential: {
          '@context': ['https://www.w3.org/2018/credentials/v1'],
          type: ['VerifiableCredential', 'InsuranceCredential'],
          issuer: { id: issuerDID },
          issuanceDate: new Date().toISOString(),
          credentialSubject: {
            id: patientDID,
            patient: patientDID,
            coverageLimit: coverageLimit,
            validTill: validTill,
            policyType: 'Health Insurance',
          },
        },
        proofFormat: 'jwt',
      });

      return credential;
    } catch (error) {
      console.error('Error issuing insurance credential:', error);
      throw error;
    }
  }

  /**
   * Issue a Provider License Credential VC
   * @param {string} issuerDID - DID of the health board/authority
   * @param {string} providerDID - DID of the provider
   * @param {string} licenseNo - License number
   * @returns {Promise<object>} Verifiable Credential
   */
  async issueProviderLicenseCredential(issuerDID, providerDID, licenseNo) {
    try {
      const credential = await this.agent.createVerifiableCredential({
        credential: {
          '@context': ['https://www.w3.org/2018/credentials/v1'],
          type: ['VerifiableCredential', 'ProviderLicense'],
          issuer: { id: issuerDID },
          issuanceDate: new Date().toISOString(),
          credentialSubject: {
            id: providerDID,
            provider: providerDID,
            licenseNo: licenseNo,
            licenseType: 'Medical Provider',
          },
        },
        proofFormat: 'jwt',
      });

      return credential;
    } catch (error) {
      console.error('Error issuing provider license credential:', error);
      throw error;
    }
  }

  /**
   * Verify a Verifiable Credential
   * @param {object} credential - The VC to verify
   * @returns {Promise<boolean>} True if valid
   */
  async verifyCredential(credential) {
    try {
      const result = await this.agent.verifyCredential({
        credential: credential,
      });

      return result.verified;
    } catch (error) {
      console.error('Error verifying credential:', error);
      return false;
    }
  }

  /**
   * Get all credentials for a DID
   * @param {string} did - The DID to query
   * @returns {Promise<Array>} Array of credentials
   */
  async getCredentialsForDID(did) {
    try {
      const credentials = await this.agent.dataStoreORMGetVerifiableCredentials({
        where: [
          {
            column: 'subject',
            value: [did],
          },
        ],
      });

      return credentials;
    } catch (error) {
      console.error('Error getting credentials:', error);
      return [];
    }
  }
}

module.exports = DIDService;

