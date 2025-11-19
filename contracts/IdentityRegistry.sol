// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title IdentityRegistry
 * @dev Manages Decentralized Identifiers (DIDs) for Patients, Providers, and Insurers
 */
contract IdentityRegistry {
    // Mapping from Ethereum address to DID string
    mapping(address => string) private addressToDID;
    
    // Mapping from DID to Ethereum address
    mapping(string => address) private didToAddress;
    
    // Mapping to track role of each address
    enum Role { None, Patient, Provider, Insurer }
    mapping(address => Role) private addressToRole;
    
    // Events
    event PatientRegistered(address indexed patientAddress, string did);
    event ProviderRegistered(address indexed providerAddress, string did);
    event InsurerRegistered(address indexed insurerAddress, string did);
    event DIDUpdated(address indexed userAddress, string oldDID, string newDID);
    
    // Modifiers
    modifier onlyUnregistered(address _address) {
        require(bytes(addressToDID[_address]).length == 0, "Address already registered");
        _;
    }
    
    modifier onlyRegistered(address _address) {
        require(bytes(addressToDID[_address]).length > 0, "Address not registered");
        _;
    }
    
    /**
     * @dev Register a patient with their DID
     * @param _did The Decentralized Identifier string (e.g., "did:ethr:0x...")
     */
    function registerPatient(string memory _did) external onlyUnregistered(msg.sender) {
        require(bytes(_did).length > 0, "DID cannot be empty");
        require(didToAddress[_did] == address(0), "DID already registered");
        
        addressToDID[msg.sender] = _did;
        didToAddress[_did] = msg.sender;
        addressToRole[msg.sender] = Role.Patient;
        
        emit PatientRegistered(msg.sender, _did);
    }
    
    /**
     * @dev Register a provider with their DID
     * @param _did The Decentralized Identifier string
     */
    function registerProvider(string memory _did) external onlyUnregistered(msg.sender) {
        require(bytes(_did).length > 0, "DID cannot be empty");
        require(didToAddress[_did] == address(0), "DID already registered");
        
        addressToDID[msg.sender] = _did;
        didToAddress[_did] = msg.sender;
        addressToRole[msg.sender] = Role.Provider;
        
        emit ProviderRegistered(msg.sender, _did);
    }
    
    /**
     * @dev Register an insurer with their DID
     * @param _did The Decentralized Identifier string
     */
    function registerInsurer(string memory _did) external onlyUnregistered(msg.sender) {
        require(bytes(_did).length > 0, "DID cannot be empty");
        require(didToAddress[_did] == address(0), "DID already registered");
        
        addressToDID[msg.sender] = _did;
        didToAddress[_did] = msg.sender;
        addressToRole[msg.sender] = Role.Insurer;
        
        emit InsurerRegistered(msg.sender, _did);
    }
    
    /**
     * @dev Get DID for an Ethereum address
     * @param _address The Ethereum address
     * @return The DID string associated with the address
     */
    function getDID(address _address) external view returns (string memory) {
        return addressToDID[_address];
    }
    
    /**
     * @dev Get Ethereum address for a DID
     * @param _did The DID string
     * @return The Ethereum address associated with the DID
     */
    function getAddress(string memory _did) external view returns (address) {
        return didToAddress[_did];
    }
    
    /**
     * @dev Get role of an address
     * @param _address The Ethereum address
     * @return The role (0=None, 1=Patient, 2=Provider, 3=Insurer)
     */
    function getRole(address _address) external view returns (Role) {
        return addressToRole[_address];
    }
    
    /**
     * @dev Check if an address is registered
     * @param _address The Ethereum address to check
     * @return True if registered, false otherwise
     */
    function isRegistered(address _address) external view returns (bool) {
        return bytes(addressToDID[_address]).length > 0;
    }
}

