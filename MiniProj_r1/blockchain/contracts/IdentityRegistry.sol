// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract IdentityRegistry {
    struct Identity {
        bytes32 biometricHash;
        string userId;
        address owner;
    }

    mapping(bytes32 => Identity) public identities;
    mapping(bytes32 => mapping(string => string)) private accountBindings;

    event IdentityRegistered(bytes32 indexed biometricHash, string userId, address owner);
    event AccountBound(bytes32 indexed biometricHash, string platform, string accountHandle);

    function registerIdentity(bytes32 biometricHash, string memory userId) external {
        require(identities[biometricHash].owner == address(0), "Identity already exists");

        identities[biometricHash] = Identity({
            biometricHash: biometricHash,
            userId: userId,
            owner: msg.sender
        });

        emit IdentityRegistered(biometricHash, userId, msg.sender);
    }

    function bindAccount(
        bytes32 biometricHash,
        string memory platform,
        string memory accountHandle
    ) external {
        Identity memory identity = identities[biometricHash];
        require(identity.owner != address(0), "Identity missing");
        require(identity.owner == msg.sender, "Only owner can bind");

        accountBindings[biometricHash][platform] = accountHandle;
        emit AccountBound(biometricHash, platform, accountHandle);
    }

    function verifyAccount(
        bytes32 biometricHash,
        string memory accountHandle
    ) external view returns (bool) {
        Identity memory identity = identities[biometricHash];
        if (identity.owner == address(0)) {
            return false;
        }
        string memory boundHandle = accountBindings[biometricHash]["instagram"];
        return keccak256(bytes(boundHandle)) == keccak256(bytes(accountHandle));
    }
}

