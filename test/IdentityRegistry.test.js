const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("IdentityRegistry", function () {
  let identityRegistry;
  let owner, patient, provider, insurer;

  beforeEach(async function () {
    [owner, patient, provider, insurer] = await ethers.getSigners();

    const IdentityRegistry = await ethers.getContractFactory("IdentityRegistry");
    identityRegistry = await IdentityRegistry.deploy();
    await identityRegistry.waitForDeployment();
  });

  it("Should register a patient", async function () {
    const patientDID = "did:ethr:0x1234567890abcdef";
    
    await expect(identityRegistry.connect(patient).registerPatient(patientDID))
      .to.emit(identityRegistry, "PatientRegistered")
      .withArgs(patient.address, patientDID);

    expect(await identityRegistry.getDID(patient.address)).to.equal(patientDID);
    expect(await identityRegistry.getRole(patient.address)).to.equal(1); // Patient role
  });

  it("Should register a provider", async function () {
    const providerDID = "did:ethr:0xabcdef1234567890";
    
    await expect(identityRegistry.connect(provider).registerProvider(providerDID))
      .to.emit(identityRegistry, "ProviderRegistered")
      .withArgs(provider.address, providerDID);

    expect(await identityRegistry.getDID(provider.address)).to.equal(providerDID);
    expect(await identityRegistry.getRole(provider.address)).to.equal(2); // Provider role
  });

  it("Should register an insurer", async function () {
    const insurerDID = "did:ethr:0x9876543210fedcba";
    
    await expect(identityRegistry.connect(insurer).registerInsurer(insurerDID))
      .to.emit(identityRegistry, "InsurerRegistered")
      .withArgs(insurer.address, insurerDID);

    expect(await identityRegistry.getDID(insurer.address)).to.equal(insurerDID);
    expect(await identityRegistry.getRole(insurer.address)).to.equal(3); // Insurer role
  });

  it("Should prevent duplicate registration", async function () {
    const did = "did:ethr:0x1234567890abcdef";
    
    await identityRegistry.connect(patient).registerPatient(did);
    
    await expect(
      identityRegistry.connect(patient).registerPatient(did)
    ).to.be.revertedWith("Address already registered");
  });

  it("Should prevent duplicate DID", async function () {
    const did = "did:ethr:0x1234567890abcdef";
    
    await identityRegistry.connect(patient).registerPatient(did);
    
    await expect(
      identityRegistry.connect(provider).registerProvider(did)
    ).to.be.revertedWith("DID already registered");
  });
});

