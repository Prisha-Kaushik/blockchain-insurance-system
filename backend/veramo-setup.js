// Simplified Veramo setup - using direct API calls
// Note: For production, use proper Veramo agent setup with plugins

const { createAgent } = require('@veramo/core');
const { DIDManager, MemoryDIDStore } = require('@veramo/did-manager');
const { EthrDIDProvider } = require('@veramo/did-provider-ethr');
const { KeyManager, MemoryKeyStore, MemoryPrivateKeyStore } = require('@veramo/key-manager');
const { KeyManagementSystem } = require('@veramo/kms-local');
const { CredentialPlugin, W3CCredential } = require('@veramo/credential-w3c');
const { DIDResolverPlugin } = require('@veramo/did-resolver');
const { Resolver } = require('did-resolver');
const ethrDidResolverModule = require('ethr-did-resolver');
const ethrDidResolver = ethrDidResolverModule.getResolver || ethrDidResolverModule.default;

// Initialize Veramo agent for DID and VC management
function createVeramoAgent(rpcUrl, networkName = 'sepolia') {
  const keyStore = new MemoryKeyStore();
  const privateKeyStore = new MemoryPrivateKeyStore();
  const didStore = new MemoryDIDStore();
  
  const agent = createAgent({
    plugins: [
      new KeyManager({
        store: keyStore,
        kms: {
          local: new KeyManagementSystem(privateKeyStore),
        },
      }),
      new DIDManager({
        store: didStore,
        defaultProvider: 'did:ethr',
        providers: {
          'did:ethr': new EthrDIDProvider({
            defaultKms: 'local',
            network: networkName,
            rpcUrl: rpcUrl,
          }),
        },
      }),
      new DIDResolverPlugin({
        resolver: new Resolver({
          ...ethrDidResolver({
            networks: [
              {
                name: networkName,
                rpcUrl: rpcUrl,
              },
            ],
          }),
        }),
      }),
      new CredentialPlugin(),
    ],
  });

  return agent;
}

module.exports = { createVeramoAgent };

