// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./IdentityRegistry.sol";
import "./PolicyContract.sol";

/**
 * @title ClaimContract
 * @dev Handles the entire insurance claim lifecycle with fraud detection
 */
contract ClaimContract {
    IdentityRegistry public identityRegistry;
    PolicyContract public policyContract;
    
    // Claim status enum
    enum ClaimStatus {
        Submitted,
        UnderReview,
        Approved,
        Rejected,
        Paid,
        FraudDetected
    }
    
    // Claim structure
    struct Claim {
        uint256 claimId;
        string patientDID;
        string providerDID;
        uint256 amount;
        string fileHash; // IPFS hash of encrypted medical file
        ClaimStatus status;
        uint256 submittedAt;
        uint256 reviewedAt;
        address reviewer;
        uint256 approvedAmount;
        string rejectionReason;
        bool isDuplicate;
    }
    
    // Mapping from claim ID to Claim
    mapping(uint256 => Claim) public claims;
    
    // Mapping to track file hashes to prevent duplicates
    mapping(string => bool) private fileHashUsed;
    
    // Mapping to track claims by patient DID
    mapping(string => uint256[]) private patientClaims;
    
    // Mapping to track claims by provider DID
    mapping(string => uint256[]) private providerClaims;
    
    // Counter for claim IDs
    uint256 private claimCounter;
    
    // Events
    event ClaimSubmitted(
        uint256 indexed claimId,
        string indexed patientDID,
        string indexed providerDID,
        uint256 amount,
        string fileHash
    );
    
    event ClaimReviewed(
        uint256 indexed claimId,
        ClaimStatus status,
        address indexed reviewer,
        uint256 approvedAmount
    );
    
    event FraudDetected(
        uint256 indexed claimId,
        string reason
    );
    
    event PaymentCompleted(
        uint256 indexed claimId,
        string indexed patientDID,
        uint256 amount
    );
    
    // Modifiers
    modifier onlyProvider() {
        require(
            identityRegistry.getRole(msg.sender) == IdentityRegistry.Role.Provider,
            "Only providers can submit claims"
        );
        _;
    }
    
    modifier onlyInsurer() {
        require(
            identityRegistry.getRole(msg.sender) == IdentityRegistry.Role.Insurer,
            "Only insurers can review claims"
        );
        _;
    }
    
    modifier validClaimId(uint256 _claimId) {
        require(_claimId > 0 && _claimId <= claimCounter, "Invalid claim ID");
        _;
    }
    
    constructor(
        address _identityRegistryAddress,
        address _policyContractAddress
    ) {
        identityRegistry = IdentityRegistry(_identityRegistryAddress);
        policyContract = PolicyContract(_policyContractAddress);
        claimCounter = 0;
    }
    
    /**
     * @dev Submit a new insurance claim
     * @param _patientDID The DID of the patient
     * @param _providerDID The DID of the provider (must match msg.sender)
     * @param _amount The claim amount in wei
     * @param _fileHash The IPFS hash of the encrypted medical file
     */
    function submitClaim(
        string memory _patientDID,
        string memory _providerDID,
        uint256 _amount,
        string memory _fileHash
    ) external onlyProvider {
        require(_amount > 0, "Claim amount must be greater than 0");
        require(bytes(_fileHash).length > 0, "File hash cannot be empty");
        require(
            identityRegistry.getAddress(_patientDID) != address(0),
            "Patient DID not registered"
        );
        require(
            identityRegistry.getAddress(_providerDID) != address(0),
            "Provider DID not registered"
        );
        require(
            keccak256(bytes(identityRegistry.getDID(msg.sender))) ==
                keccak256(bytes(_providerDID)),
            "Provider DID must match sender"
        );
        
        // Fraud detection: Check for duplicate file hash
        bool isDuplicate = fileHashUsed[_fileHash];
        
        claimCounter++;
        uint256 newClaimId = claimCounter;
        
        claims[newClaimId] = Claim({
            claimId: newClaimId,
            patientDID: _patientDID,
            providerDID: _providerDID,
            amount: _amount,
            fileHash: _fileHash,
            status: isDuplicate ? ClaimStatus.FraudDetected : ClaimStatus.Submitted,
            submittedAt: block.timestamp,
            reviewedAt: 0,
            reviewer: address(0),
            approvedAmount: 0,
            rejectionReason: "",
            isDuplicate: isDuplicate
        });
        
        if (!isDuplicate) {
            fileHashUsed[_fileHash] = true;
        } else {
            emit FraudDetected(newClaimId, "Duplicate file hash detected");
        }
        
        patientClaims[_patientDID].push(newClaimId);
        providerClaims[_providerDID].push(newClaimId);
        
        emit ClaimSubmitted(
            newClaimId,
            _patientDID,
            _providerDID,
            _amount,
            _fileHash
        );
    }
    
    /**
     * @dev Review a claim (approve or reject)
     * @param _claimId The ID of the claim to review
     * @param _approve True to approve, false to reject
     * @param _approvedAmount The amount to approve (can be less than requested)
     * @param _rejectionReason Reason for rejection (if rejecting)
     */
    function reviewClaim(
        uint256 _claimId,
        bool _approve,
        uint256 _approvedAmount,
        string memory _rejectionReason
    ) external onlyInsurer validClaimId(_claimId) {
        Claim storage claim = claims[_claimId];
        
        require(
            claim.status == ClaimStatus.Submitted ||
                claim.status == ClaimStatus.UnderReview,
            "Claim already processed"
        );
        
        // Verify policy VC
        (
            bool isValid,
            uint256 coverageLimit,
            uint256 remainingBalance
        ) = policyContract.verifyPolicyVC(claim.patientDID);
        
        if (!isValid) {
            claim.status = ClaimStatus.Rejected;
            claim.rejectionReason = "Invalid or expired policy";
            claim.reviewedAt = block.timestamp;
            claim.reviewer = msg.sender;
            
            emit ClaimReviewed(_claimId, ClaimStatus.Rejected, msg.sender, 0);
            return;
        }
        
        // Fraud detection: Check coverage limit
        if (_approve) {
            require(
                _approvedAmount <= claim.amount,
                "Approved amount cannot exceed claim amount"
            );
            require(
                _approvedAmount <= remainingBalance,
                "Approved amount exceeds remaining coverage"
            );
            
            // Additional fraud checks
            if (claim.isDuplicate) {
                claim.status = ClaimStatus.FraudDetected;
                emit FraudDetected(_claimId, "Duplicate claim detected");
                emit ClaimReviewed(
                    _claimId,
                    ClaimStatus.FraudDetected,
                    msg.sender,
                    0
                );
                return;
            }
            
            claim.status = ClaimStatus.Approved;
            claim.approvedAmount = _approvedAmount;
            
            // Update policy balance
            policyContract.updateCoverageBalance(
                claim.patientDID,
                _approvedAmount
            );
            
            // Mark as paid
            claim.status = ClaimStatus.Paid;
            emit PaymentCompleted(_claimId, claim.patientDID, _approvedAmount);
        } else {
            claim.status = ClaimStatus.Rejected;
            claim.rejectionReason = bytes(_rejectionReason).length > 0
                ? _rejectionReason
                : "Claim rejected by insurer";
        }
        
        claim.reviewedAt = block.timestamp;
        claim.reviewer = msg.sender;
        
        emit ClaimReviewed(
            _claimId,
            claim.status,
            msg.sender,
            claim.approvedAmount
        );
    }
    
    /**
     * @dev Get claim status and details
     * @param _claimId The ID of the claim
     * @return claim The complete claim structure
     */
    function getClaimStatus(uint256 _claimId)
        external
        view
        validClaimId(_claimId)
        returns (Claim memory)
    {
        return claims[_claimId];
    }
    
    /**
     * @dev Get all claims for a patient
     * @param _patientDID The DID of the patient
     * @return claimIds Array of claim IDs
     */
    function getPatientClaims(string memory _patientDID)
        external
        view
        returns (uint256[] memory)
    {
        return patientClaims[_patientDID];
    }
    
    /**
     * @dev Get all claims for a provider
     * @param _providerDID The DID of the provider
     * @return claimIds Array of claim IDs
     */
    function getProviderClaims(string memory _providerDID)
        external
        view
        returns (uint256[] memory)
    {
        return providerClaims[_providerDID];
    }
    
    /**
     * @dev Get total number of claims
     * @return The total claim count
     */
    function getTotalClaims() external view returns (uint256) {
        return claimCounter;
    }
    
    /**
     * @dev Check if a file hash has been used (fraud detection)
     * @param _fileHash The IPFS file hash to check
     * @return True if hash has been used before
     */
    function isFileHashUsed(string memory _fileHash)
        external
        view
        returns (bool)
    {
        return fileHashUsed[_fileHash];
    }
}

