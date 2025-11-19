const fs = require('fs');
const crypto = require('crypto');
require('dotenv').config();

// Try to import IPFS client, but handle gracefully if it fails
let ipfsClient;
try {
  ipfsClient = require('ipfs-http-client');
} catch (e) {
  console.warn('IPFS client not available. IPFS features will be limited.');
}

class IPFSService {
  constructor() {
    // Initialize IPFS client
    if (!ipfsClient) {
      this.ipfs = null;
      console.warn('IPFS service initialized without client. Some features may not work.');
      return;
    }

    const ipfsApiUrl = process.env.IPFS_API_URL || 'https://ipfs.infura.io:5001';
    const projectId = process.env.IPFS_PROJECT_ID;
    const projectSecret = process.env.IPFS_PROJECT_SECRET;

    try {
      if (projectId && projectSecret) {
        // Use Infura IPFS with authentication
        const auth = 'Basic ' + Buffer.from(projectId + ':' + projectSecret).toString('base64');
        this.ipfs = ipfsClient.create({
          url: ipfsApiUrl,
          headers: {
            authorization: auth,
          },
        });
      } else {
        // Use public IPFS gateway (for development)
        this.ipfs = ipfsClient.create({
          url: ipfsApiUrl,
        });
      }
    } catch (error) {
      console.warn('Failed to initialize IPFS client:', error.message);
      this.ipfs = null;
    }
  }

  /**
   * Encrypt file data before uploading
   * @param {Buffer} data - File data to encrypt
   * @param {string} key - Encryption key (32 bytes hex string)
   * @returns {Buffer} Encrypted data
   */
  encryptFile(data, key) {
    const algorithm = 'aes-256-cbc';
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(algorithm, Buffer.from(key, 'hex'), iv);

    let encrypted = cipher.update(data);
    encrypted = Buffer.concat([encrypted, cipher.final()]);

    return {
      iv: iv.toString('hex'),
      encryptedData: encrypted.toString('hex'),
    };
  }

  /**
   * Upload encrypted medical file to IPFS
   * @param {Buffer|string} fileData - File data or file path
   * @param {string} encryptionKey - Optional encryption key
   * @returns {Promise<{hash: string, size: number}>}
   */
  async uploadFile(fileData, encryptionKey = null) {
    if (!this.ipfs) {
      // Fallback: generate a mock hash for development
      const hash = 'Qm' + crypto.createHash('sha256').update(fileData).digest('hex').slice(0, 44);
      return {
        hash: hash,
        size: Buffer.isBuffer(fileData) ? fileData.length : fileData.length,
        path: hash,
      };
    }

    try {
      let dataToUpload = fileData;

      // If fileData is a path, read the file
      if (typeof fileData === 'string' && fs.existsSync(fileData)) {
        dataToUpload = fs.readFileSync(fileData);
      }

      // Encrypt if key provided
      if (encryptionKey) {
        const encrypted = this.encryptFile(dataToUpload, encryptionKey);
        dataToUpload = Buffer.from(JSON.stringify(encrypted));
      }

      // Upload to IPFS
      const result = await this.ipfs.add(dataToUpload, {
        pin: true, // Pin the file to keep it available
      });

      return {
        hash: result.cid.toString(),
        size: result.size,
        path: result.path,
      };
    } catch (error) {
      console.error('Error uploading to IPFS:', error);
      throw error;
    }
  }

  /**
   * Retrieve file from IPFS
   * @param {string} hash - IPFS hash (CID)
   * @returns {Promise<Buffer>} File data
   */
  async retrieveFile(hash) {
    if (!this.ipfs) {
      // Fallback: return mock data for development
      return Buffer.from('Mock file data for development');
    }

    try {
      const chunks = [];
      for await (const chunk of this.ipfs.cat(hash)) {
        chunks.push(chunk);
      }
      return Buffer.concat(chunks);
    } catch (error) {
      console.error('Error retrieving from IPFS:', error);
      throw error;
    }
  }

  /**
   * Decrypt file data
   * @param {Buffer} encryptedData - Encrypted data
   * @param {string} key - Decryption key
   * @param {string} iv - Initialization vector (hex)
   * @returns {Buffer} Decrypted data
   */
  decryptFile(encryptedData, key, iv) {
    const algorithm = 'aes-256-cbc';
    const decipher = crypto.createDecipheriv(
      algorithm,
      Buffer.from(key, 'hex'),
      Buffer.from(iv, 'hex')
    );

    let decrypted = decipher.update(encryptedData);
    decrypted = Buffer.concat([decrypted, decipher.final()]);

    return decrypted;
  }

  /**
   * Get IPFS gateway URL for a hash
   * @param {string} hash - IPFS hash
   * @returns {string} Gateway URL
   */
  getGatewayURL(hash) {
    return `https://ipfs.io/ipfs/${hash}`;
  }
}

module.exports = IPFSService;

