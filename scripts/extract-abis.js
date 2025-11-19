const fs = require('fs');
const path = require('path');

// Extract ABIs from compiled artifacts and copy to frontend
const artifactsDir = path.join(__dirname, '../artifacts/contracts');
const frontendAbisDir = path.join(__dirname, '../frontend/src/abis');

// Ensure frontend abis directory exists
if (!fs.existsSync(frontendAbisDir)) {
  fs.mkdirSync(frontendAbisDir, { recursive: true });
}

const contracts = ['IdentityRegistry', 'PolicyContract', 'ClaimContract'];

contracts.forEach((contractName) => {
  const artifactPath = path.join(artifactsDir, `${contractName}.sol/${contractName}.json`);
  
  if (fs.existsSync(artifactPath)) {
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const abiPath = path.join(frontendAbisDir, `${contractName}.json`);
    
    fs.writeFileSync(abiPath, JSON.stringify(artifact.abi, null, 2));
    console.log(`✅ Extracted ABI for ${contractName}`);
  } else {
    console.warn(`⚠️  Artifact not found for ${contractName}. Run 'npm run compile' first.`);
  }
});

console.log('\n✅ ABI extraction complete!');

