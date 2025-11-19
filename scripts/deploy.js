const hre = require("hardhat");

async function main() {
  console.log("Deploying contracts to", hre.network.name, "network...\n");

  // Get deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await hre.ethers.provider.getBalance(deployer.address)).toString(), "\n");

  // Deploy IdentityRegistry
  console.log("Deploying IdentityRegistry...");
  const IdentityRegistry = await hre.ethers.getContractFactory("IdentityRegistry");
  const identityRegistry = await IdentityRegistry.deploy();
  await identityRegistry.waitForDeployment();
  const identityRegistryAddress = await identityRegistry.getAddress();
  console.log("IdentityRegistry deployed to:", identityRegistryAddress);

  // Deploy PolicyContract
  console.log("\nDeploying PolicyContract...");
  const PolicyContract = await hre.ethers.getContractFactory("PolicyContract");
  const policyContract = await PolicyContract.deploy(identityRegistryAddress);
  await policyContract.waitForDeployment();
  const policyContractAddress = await policyContract.getAddress();
  console.log("PolicyContract deployed to:", policyContractAddress);

  // Deploy ClaimContract
  console.log("\nDeploying ClaimContract...");
  const ClaimContract = await hre.ethers.getContractFactory("ClaimContract");
  const claimContract = await ClaimContract.deploy(
    identityRegistryAddress,
    policyContractAddress
  );
  await claimContract.waitForDeployment();
  const claimContractAddress = await claimContract.getAddress();
  console.log("ClaimContract deployed to:", claimContractAddress);

  console.log("\n=== Deployment Summary ===");
  console.log("IdentityRegistry:", identityRegistryAddress);
  console.log("PolicyContract:", policyContractAddress);
  console.log("ClaimContract:", claimContractAddress);
  console.log("\nSave these addresses to your .env file!");

  // Save deployment addresses to a file
  const fs = require("fs");
  const network = await hre.ethers.provider.getNetwork();
  const deploymentInfo = {
    network: hre.network.name,
    chainId: network.chainId.toString(),
    deployer: deployer.address,
    contracts: {
      IdentityRegistry: identityRegistryAddress,
      PolicyContract: policyContractAddress,
      ClaimContract: claimContractAddress,
    },
    deployedAt: new Date().toISOString(),
  };

  // Ensure deployments directory exists
  if (!fs.existsSync("deployments")) {
    fs.mkdirSync("deployments", { recursive: true });
  }

  fs.writeFileSync(
    `deployments/${hre.network.name}.json`,
    JSON.stringify(deploymentInfo, null, 2)
  );
  console.log(`\nDeployment info saved to deployments/${hre.network.name}.json`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

