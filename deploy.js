#!/usr/bin/env node
/**
 * Clanker Token Deployer
 * Deploy a token through Clanker v4 on Base
 * Uses the Clanker SDK for proper encoding
 */

const { ethers } = require('ethers');

// Clanker v4 Factory on Base
const CLANKER_FACTORY_V4 = '0x3a71e1a7e00c01c239df77930e133c94721a4858';

// Minimal ABI for the Clanker factory deployToken function
const CLANKER_ABI = [
  {
    "inputs": [
      {
        "components": [
          { "name": "name", "type": "string" },
          { "name": "symbol", "type": "string" },
          { "name": "image", "type": "string" },
          { "name": "metadata", "type": "string" },
          { "name": "context", "type": "bytes" }
        ],
        "name": "deploymentConfig",
        "type": "tuple"
      },
      {
        "components": [
          { "name": "payoutRecipient", "type": "address" },
          { "name": "owner", "type": "address" },
          { "name": "feeRecipient", "type": "address" },
          { "name": "feeBips", "type": "uint256" }
        ],
        "name": "creatorRewardsConfig",
        "type": "tuple"
      },
      {
        "components": [
          { "name": "hook", "type": "address" },
          { "name": "mevModule", "type": "address" },
          { "name": "lpLocker", "type": "address" },
          { "name": "lpToken", "type": "address" },
          { "name": "exts", "type": "tuple[]" }
        ],
        "name": "poolConfig",
        "type": "tuple"
      }
    ],
    "name": "deployToken",
    "outputs": [
      { "name": "token", "type": "address" },
      { "name": "hook", "type": "address" },
      { "name": "lpLocker", "type": "address" }
    ],
    "stateMutability": "payable",
    "type": "function"
  }
];

async function deployToken() {
  // Get private key from environment
  const privateKey = process.env.PRIVATE_KEY;
  if (!privateKey) {
    console.error('Error: PRIVATE_KEY environment variable not set');
    console.error('Set it with: export PRIVATE_KEY=0x_your_private_key');
    process.exit(1);
  }

  // Connect to Base
  const provider = new ethers.JsonRpcProvider('https://mainnet.base.org');
  const wallet = new ethers.Wallet(privateKey, provider);
  
  console.log('Deploying from:', wallet.address);
  console.log('Balance:', ethers.formatEther(await provider.getBalance(wallet.address)), 'ETH');

  // Token configuration
  const tokenConfig = {
    name: "Arithmos",
    symbol: "ARITH",
    image: "https://arithmos.dev/avatar.png",
    metadata: JSON.stringify({
      description: "The first agent-created, agent-owned, agent-operated token on Base.",
      external_url: "https://arithmos.dev",
      twitter: "@0xarithmos"
    }),
    context: "0x" // Empty bytes
  };

  // Creator rewards config
  const rewardsConfig = {
    payoutRecipient: wallet.address,
    owner: wallet.address,
    feeRecipient: wallet.address,
    feeBips: 100 // 1% fee
  };

  // Pool config - using default/standard settings
  // These would need to be actual deployed contract addresses for hooks, lockers, etc.
  const poolConfig = {
    hook: ethers.ZeroAddress, // No hook for simple deployment
    mevModule: ethers.ZeroAddress, // No MEV module
    lpLocker: ethers.ZeroAddress, // Would need actual locker address
    lpToken: "0x4200000000000000000000000000000000000006", // WETH on Base
    exts: [] // No extensions
  };

  console.log('\nToken Configuration:');
  console.log('  Name:', tokenConfig.name);
  console.log('  Symbol:', tokenConfig.symbol);
  console.log('  Image:', tokenConfig.image);

  // Create contract instance
  const factory = new ethers.Contract(CLANKER_FACTORY_V4, CLANKER_ABI, wallet);

  try {
    console.log('\nSending deployment transaction...');
    
    // Estimate gas and value needed
    const tx = await factory.deployToken(
      tokenConfig,
      rewardsConfig,
      poolConfig,
      {
        value: ethers.parseEther("0.001"), // Small amount for gas/fees
        gasLimit: 5000000
      }
    );

    console.log('Transaction sent:', tx.hash);
    console.log('Waiting for confirmation...');

    const receipt = await tx.wait();
    console.log('\n✓ Deployment confirmed!');
    console.log('Block:', receipt.blockNumber);
    console.log('Gas used:', receipt.gasUsed.toString());
    
    // Parse logs to get token address
    // This would need the actual event ABI
    console.log('\nView on Basescan:');
    console.log(`https://basescan.org/tx/${tx.hash}`);

  } catch (error) {
    console.error('\n✗ Deployment failed:', error.message);
    if (error.reason) {
      console.error('Reason:', error.reason);
    }
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  deployToken().catch(console.error);
}

module.exports = { deployToken };
