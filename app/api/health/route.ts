import { BOT_CONFIG } from "@/lib/telegram/config"

export async function GET() {
  const healthChecks = {
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    services: {
      telegram: {
        configured: !!BOT_CONFIG.BOT_TOKEN,
        status: BOT_CONFIG.BOT_TOKEN ? "ready" : "missing_token",
      },
      ai: {
        openai: !!BOT_CONFIG.OPENAI_API_KEY,
        anthropic: !!BOT_CONFIG.ANTHROPIC_API_KEY,
        status: BOT_CONFIG.OPENAI_API_KEY || BOT_CONFIG.ANTHROPIC_API_KEY ? "ready" : "no_ai_keys",
      },
      blockchain: {
        ethereum: !!BOT_CONFIG.ETHEREUM_RPC_URL,
        bsc: !!BOT_CONFIG.BSC_RPC_URL,
        polygon: !!BOT_CONFIG.POLYGON_RPC_URL,
        avalanche: !!BOT_CONFIG.AVALANCHE_RPC_URL,
        moralis: !!BOT_CONFIG.MORALIS_API_KEY,
        status: "live_data_enabled",
      },
      twitter: {
        configured: !!(BOT_CONFIG.TWITTER_API_KEY && BOT_CONFIG.TWITTER_API_SECRET),
        status: BOT_CONFIG.TWITTER_API_KEY && BOT_CONFIG.TWITTER_API_SECRET ? "ready" : "missing_credentials",
      },
      media: {
        fal: !!BOT_CONFIG.FAL_KEY,
        status: BOT_CONFIG.FAL_KEY ? "ready" : "missing_fal_key",
      },
    },
    dataStatus: {
      liveDataOnly: BOT_CONFIG.FEATURES.LIVE_DATA_ONLY,
      mockDataDisabled: true,
      lastHealthCheck: new Date().toISOString(),
    },
    features: BOT_CONFIG.FEATURES,
    environment: BOT_CONFIG.ENVIRONMENT,
    version: "1.0.0",
  }

  try {
    // Test CoinGecko API
    const coinGeckoTest = await fetch("https://api.coingecko.com/api/v3/ping", {
      signal: AbortSignal.timeout(5000),
    })
    healthChecks.services.blockchain.coinGeckoApi = coinGeckoTest.ok

    // Test if Moralis is configured
    if (BOT_CONFIG.MORALIS_API_KEY) {
      healthChecks.services.blockchain.moralisConfigured = true
    }
  } catch (error) {
    console.error("[v0] Health check API test failed:", error)
    healthChecks.services.blockchain.apiTestFailed = true
  }

  return Response.json(healthChecks)
}
