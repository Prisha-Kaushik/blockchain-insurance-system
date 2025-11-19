const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ClaimContract - Full Workflow", function () {
  let identityRegistry, policyContract, claimContract;
  let insurer, patient, provider;

  beforeEach(async function () {
    [insurer, patient, provider] = await ethers.getSigners();

    // Deploy IdentityRegistry
    const IdentityRegistry = await ethers.getContractFactory("IdentityRegistry");
    identityRegistry = await IdentityRegistry.deploy();
    await identityRegistry.waitForDeployment();

    // Deploy PolicyContract
    const PolicyContract = await ethers.getContractFactory("PolicyContract");
    policyContract = await PolicyContract.deploy(await identityRegistry.getAddress());
    await policyContract.waitForDeployment();

    // Deploy ClaimContract
    const ClaimContract = await ethers.getContractFactory("ClaimContract");
    claimContract = await ClaimContract.deploy(
      await identityRegistry.getAddress(),
      await policyContract.getAddress()
    );
    await claimContract.waitForDeployment();

    // Register all parties
    const patientDID = "did:ethr:patient123";
    const providerDID = "did:ethr:provider123";
    const insurerDID = "did:ethr:insurer123";

    await identityRegistry.connect(patient).registerPatient(patientDID);
    await identityRegistry.connect(provider).registerProvider(providerDID);
    await identityRegistry.connect(insurer).registerInsurer(insurerDID);

    // Issue policy
    const coverageLimit = ethers.parseEther("10.0");
    const validTill = Math.floor(Date.now() / 1000) + 365 * 24 * 60 * 60; // 1 year from now

    await policyContract.connect(insurer).issuePolicyVC(
      patientDID,
      coverageLimit,
      validTill
    );
  });

  it("Should submit a claim successfully", async function () {
    const patientDID = "did:ethr:patient123";
    const providerDID = "did:ethr:provider123";
    const amount = ethers.parseEther("1.0");
    const fileHash = "QmTestHash123";

    await expect(
      claimContract.connect(provider).submitClaim(
        patientDID,
        providerDID,
        amount,
        fileHash
      )
    )
      .to.emit(claimContract, "ClaimSubmitted")
      .withArgs(1, patientDID, providerDID, amount, fileHash);

    const claim = await claimContract.getClaimStatus(1);
    expect(claim.status).to.equal(0); // Submitted
    expect(claim.amount).to.equal(amount);
  });

  it("Should detect duplicate file hash (fraud)", async function () {
    const patientDID = "did:ethr:patient123";
    const providerDID = "did:ethr:provider123";
    const amount = ethers.parseEther("1.0");
    const fileHash = "QmDuplicateHash";

    // Submit first claim
    await claimContract.connect(provider).submitClaim(
      patientDID,
      providerDID,
      amount,
      fileHash
    );

    // Try to submit duplicate
    await expect(
      claimContract.connect(provider).submitClaim(
        patientDID,
        providerDID,
        amount,
        fileHash
      )
    ).to.emit(claimContract, "FraudDetected");
  });

  it("Should approve and pay a claim", async function () {
    const patientDID = "did:ethr:patient123";
    const providerDID = "did:ethr:provider123";
    const amount = ethers.parseEther("2.0");
    const fileHash = "QmApprovedHash";
    const approvedAmount = ethers.parseEther("2.0");

    // Submit claim
    await claimContract.connect(provider).submitClaim(
      patientDID,
      providerDID,
      amount,
      fileHash
    );

    // Approve claim
    await expect(
      claimContract.connect(insurer).reviewClaim(
        1,
        true,
        approvedAmount,
        ""
      )
    )
      .to.emit(claimContract, "ClaimReviewed")
      .to.emit(claimContract, "PaymentCompleted");

    const claim = await claimContract.getClaimStatus(1);
    expect(claim.status).to.equal(4); // Paid
    expect(claim.approvedAmount).to.equal(approvedAmount);
  });

  it("Should reject a claim", async function () {
    const patientDID = "did:ethr:patient123";
    const providerDID = "did:ethr:provider123";
    const amount = ethers.parseEther("1.0");
    const fileHash = "QmRejectedHash";

    // Submit claim
    await claimContract.connect(provider).submitClaim(
      patientDID,
      providerDID,
      amount,
      fileHash
    );

    // Reject claim
    await expect(
      claimContract.connect(insurer).reviewClaim(
        1,
        false,
        0,
        "Invalid claim"
      )
    ).to.emit(claimContract, "ClaimReviewed");

    const claim = await claimContract.getClaimStatus(1);
    expect(claim.status).to.equal(3); // Rejected
    expect(claim.rejectionReason).to.equal("Invalid claim");
  });
});

