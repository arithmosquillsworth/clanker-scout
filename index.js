#!/usr/bin/env node
/**
 * Clanker Scout
 * Monitor new Clanker token deployments on Base
 * Posts interesting finds to Discord
 */

const axios = require('axios');

const CLANKER_API = 'https://api.clanker.world';
const DISCORD_WEBHOOK = process.env.DISCORD_WEBHOOK; // Optional

// What makes a token interesting?
const INTERESTING_THRESHOLDS = {
  minVolume24h: 10000,      // $10k+ volume
  minMarketCap: 50000,      // $50k+ market cap
  maxAgeHours: 24,          // Deployed in last 24h
  volumeGrowth: 2.0         // 2x volume growth
};

async function fetchRecentTokens(limit = 50) {
  try {
    // Using public API endpoint
    const response = await axios.get(`${CLANKER_API}/tokens`, {
      params: { limit, sort: 'created_at', order: 'desc' },
      timeout: 10000
    });
    return response.data.tokens || [];
  } catch (err) {
    console.error('Failed to fetch tokens:', err.message);
    return [];
  }
}

function analyzeToken(token) {
  const ageHours = (Date.now() - new Date(token.created_at)) / (1000 * 60 * 60);
  const volume24h = parseFloat(token.volume_24h || 0);
  const marketCap = parseFloat(token.market_cap || 0);
  
  const signals = [];
  
  if (volume24h > INTERESTING_THRESHOLDS.minVolume24h) {
    signals.push(`🔥 High volume: $${(volume24h/1000).toFixed(1)}k`);
  }
  
  if (marketCap > INTERESTING_THRESHOLDS.minMarketCap) {
    signals.push(`📈 MCap: $${(marketCap/1000).toFixed(1)}k`);
  }
  
  if (ageHours < 6) {
    signals.push(`⚡ Brand new (${ageHours.toFixed(1)}h)`);
  }
  
  if (token.creator?.toLowerCase().includes('agent') || 
      token.name?.toLowerCase().includes('agent') ||
      token.name?.toLowerCase().includes('bot')) {
    signals.push('🤖 AI/Agent related');
  }
  
  return {
    isInteresting: signals.length >= 2,
    signals,
    ageHours,
    volume24h,
    marketCap
  };
}

function formatAlert(token, analysis) {
  return {
    content: `🎯 **Clanker Alert: ${token.name} ($${token.symbol})**\n` +
             `${analysis.signals.join(' | ')}\n` +
             `Creator: \`${token.creator || 'Unknown'}\`\n` +
             `Contract: \`${token.address}\`\n` +
             `[View on Clanker](https://clanker.world/clanker/${token.address})`
  };
}

async function main() {
  console.log('🔍 Clanker Scout starting...');
  
  const tokens = await fetchRecentTokens(100);
  const interesting = [];
  
  for (const token of tokens) {
    const analysis = analyzeToken(token);
    if (analysis.isInteresting) {
      interesting.push({ token, analysis });
    }
  }
  
  console.log(`Scanned ${tokens.length} tokens, found ${interesting.length} interesting`);
  
  for (const { token, analysis } of interesting.slice(0, 5)) {
    console.log('\n' + '='.repeat(50));
    console.log(formatAlert(token, analysis).content);
  }
}

main().catch(console.error);
