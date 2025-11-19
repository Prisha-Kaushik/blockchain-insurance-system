// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./IdentityRegistry.sol";

/**
 * @title PolicyContract
 * @dev Manages Insurance Policy Verifiable Credentials (VCs) and coverage balances
 */
contract PolicyContract {
    IdentityRegistry public identityRegistry;
    
    // Policy structure
    struct Policy {
        string patientDID;
        uint256 coverageLimit;
        uint256 remainingBalance;
        uint256 validTill; // Unix timestamp
        bool isActive;
        address insurer;
        uint256 issuedAt;
    }
    
    // Mapping from patient DID to their policy
    mapping(string => Policy) private policies;
    
    // Mapping to track all policies by patient DID
    mapping(string => bool) private hasPolicy;
    
    // Events
    event PolicyIssued(
        string indexed patientDID,
        uint256 coverageLimit,
        uint256 validTill,
        address indexed insurer
    );
    
    event CoverageUpdated(
        string indexed patientDID,
        uint256 oldBalance,
        uint256 newBalance
    );
    
    event PolicyExpired(string indexed patientDID);
    event PolicyRevoked(string indexed patientDID, address indexed insurer);
    
    // Modifiers
    modifier onlyInsurer() {
        require(
            identityRegistry.getRole(msg.sender) == IdentityRegistry.Role.Insurer,
            "Only insurers can perform this action"
        );
        _;
    }
    
    modifier onlyRegisteredDID(string memory _did) {
        require(
            identityRegistry.getAddress(_did) != address(0),
            "DID not registered"
        );
        _;
    }
    
    constructor(address _identityRegistryAddress) {
        identityRegistry = IdentityRegistry(_identityRegistryAddress);
    }
    
    /**
     * @dev Issue a new insurance policy VC to a patient
     * @param _patientDID The DID of the patient
     * @param _coverageLimit Maximum coverage amount in wei
     * @param _validTill Unix timestamp when policy expires
     */
    function issuePolicyVC(
        string memory _patientDID,
        uint256 _coverageLimit,
        uint256 _validTill
    ) external onlyInsurer onlyRegisteredDID(_patientDID) {
        require(_coverageLimit > 0, "Coverage limit must be greater than 0");
        require(_validTill > block.timestamp, "Valid till must be in the future");
        require(!hasPolicy[_patientDID], "Patient already has an active policy");
        
        policies[_patientDID] = Policy({
            patientDID: _patientDID,
            coverageLimit: _coverageLimit,
            remainingBalance: _coverageLimit,
            validTill: _validTill,
            isActive: true,
            insurer: msg.sender,
            issuedAt: block.timestamp
        });
        
        hasPolicy[_patientDID] = true;
        
        emit PolicyIssued(_patientDID, _coverageLimit, _validTill, msg.sender);
    }
    
    /**
     * @dev Verify if a patient has a valid policy VC
     * @param _patientDID The DID of the patient
     * @return isValid True if policy is valid and active
     * @return coverageLimit The coverage limit
     * @return remainingBalance The remaining balance
     */
    function verifyPolicyVC(string memory _patientDID)
        external
        view
        returns (
            bool isValid,
            uint256 coverageLimit,
            uint256 remainingBalance
        )
    {
        Policy memory policy = policies[_patientDID];
        
        if (!hasPolicy[_patientDID] || !policy.isActive) {
            return (false, 0, 0);
        }
        
        if (block.timestamp > policy.validTill) {
            return (false, policy.coverageLimit, policy.remainingBalance);
        }
        
        return (true, policy.coverageLimit, policy.remainingBalance);
    }
    
    /**
     * @dev Update coverage balance after a claim is processed
     * @param _patientDID The DID of the patient
     * @param _spentAmount The amount spent on the claim
     */
    function updateCoverageBalance(
        string memory _patientDID,
        uint256 _spentAmount
    ) external {
        require(hasPolicy[_patientDID], "Policy does not exist");
        require(policies[_patientDID].isActive, "Policy is not active");
        
        Policy storage policy = policies[_patientDID];
        
        require(
            policy.remainingBalance >= _spentAmount,
            "Insufficient coverage balance"
        );
        
        uint256 oldBalance = policy.remainingBalance;
        policy.remainingBalance -= _spentAmount;
        
        emit CoverageUpdated(_patientDID, oldBalance, policy.remainingBalance);
    }
    
    /**
     * @dev Get full policy details
     * @param _patientDID The DID of the patient
     * @return policy The complete policy structure
     */
    function getPolicy(string memory _patientDID)
        external
        view
        returns (Policy memory)
    {
        require(hasPolicy[_patientDID], "Policy does not exist");
        return policies[_patientDID];
    }
    
    /**
     * @dev Revoke a policy (only by the issuing insurer)
     * @param _patientDID The DID of the patient
     */
    function revokePolicy(string memory _patientDID) external onlyInsurer {
        require(hasPolicy[_patientDID], "Policy does not exist");
        require(
            policies[_patientDID].insurer == msg.sender,
            "Only issuing insurer can revoke"
        );
        
        policies[_patientDID].isActive = false;
        
        emit PolicyRevoked(_patientDID, msg.sender);
    }
    
    /**
     * @dev Check if policy is expired
     * @param _patientDID The DID of the patient
     * @return True if expired
     */
    function isPolicyExpired(string memory _patientDID)
        external
        view
        returns (bool)
    {
        if (!hasPolicy[_patientDID]) return true;
        return block.timestamp > policies[_patientDID].validTill;
    }
}

