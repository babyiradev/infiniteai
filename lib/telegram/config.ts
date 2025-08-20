export const BOT_CONFIG = {
  // Bot settings
  BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN || "8194934904:AAHxwKnqTjJzqCmY1_G5HSF6xh4_0lgP_wQ",
  BOT_USERNAME: process.env.BOT_USERNAME || "YourBotUsername",
  WEBHOOK_URL: process.env.WEBHOOK_URL || "",

  // AI settings
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || "",
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || "",

  // Twitter settings
  TWITTER_API_KEY: process.env.TWITTER_API_KEY || "",
  TWITTER_API_SECRET: process.env.TWITTER_API_SECRET || "",
  TWITTER_ACCESS_TOKEN: process.env.TWITTER_ACCESS_TOKEN || "",
  TWITTER_ACCESS_TOKEN_SECRET: process.env.TWITTER_ACCESS_TOKEN_SECRET || "",
  TWITTER_BEARER_TOKEN: process.env.TWITTER_BEARER_TOKEN || "",

  // Blockchain settings
  ETHEREUM_RPC_URL: process.env.ETHEREUM_RPC_URL || "https://eth-mainnet.g.alchemy.com/v2/demo",
  BSC_RPC_URL: process.env.BSC_RPC_URL || "https://bsc-dataseed.binance.org/",
  POLYGON_RPC_URL: process.env.POLYGON_RPC_URL || "https://polygon-rpc.com/",
  AVALANCHE_RPC_URL: process.env.AVALANCHE_RPC_URL || "https://api.avax.network/ext/bc/C/rpc",

  // Live data APIs
  MORALIS_API_KEY: process.env.MORALIS_API_KEY || "",
  COINGECKO_API_KEY: process.env.COINGECKO_API_KEY || "", // Optional, for higher rate limits
  DEXTOOLS_API_KEY: process.env.DEXTOOLS_API_KEY || "", // Optional, for premium features

  // Media generation
  FAL_KEY: process.env.FAL_KEY || "",

  // Moderation settings
  MAX_WARNINGS: 3,
  MUTE_DURATION: 60 * 60, // 1 hour in seconds
  SPAM_THRESHOLD: 5, // messages per minute

  // Production settings
  ENVIRONMENT: process.env.NODE_ENV || "production",
  LOG_LEVEL: process.env.LOG_LEVEL || "info",
  HEALTH_CHECK_INTERVAL: 30000, // 30 seconds
  API_RATE_LIMIT: 100, // requests per minute

  // Features
  FEATURES: {
    AI_CHAT: true,
    CRYPTO_SEARCH: true,
    AUTO_MODERATION: true,
    ADMIN_MANAGEMENT: true,
    SPAM_PROTECTION: true,
    FLOOD_PROTECTION: true,
    BLOCKCHAIN_MONITORING: true,
    MEDIA_GENERATION: true,
    MUSIC_PLAYER: true,
    SCHEDULER: true,
    TWITTER_INTEGRATION: true,
    MEME_GENERATION: true,
    BURN_TRACKING: true,
    REWARD_TRACKING: true,
    LIVE_DATA_ONLY: true, // Ensure no mock data is used
  },
}

export const COMMANDS = {
  // AI Commands
  AI: ["/ai", "/paal"],
  CRYPTO: ["/crypto"],
  TRAIN: ["/train"],
  MODEL: ["/model"],

  // Admin Commands
  PROMOTE: ["/promote"],
  DEMOTE: ["/demote"],
  ADMIN_LIST: ["/adminlist"],

  // Moderation Commands
  WARN: ["/warn"],
  MUTE: ["/mute"],
  BAN: ["/ban"],
  KICK: ["/kick"],

  // Blockchain Commands
  BLOCKCHAIN: ["/blockchain"],
  WEB3: ["/web3"],
  MONITOR: ["/monitor"],
  UNMONITOR: ["/unmonitor"],
  MONITORED: ["/monitored"],
  ADD: ["/add"],

  // Trading Commands
  TRACK: ["/track"],
  UNTRACK: ["/untrack"],
  TRACKED: ["/tracked"],

  // Twitter Commands
  TWEET: ["/tweet"],
  TWEETPOST: ["/tweetpost"],
  TWEETRAID: ["/tweetraid"],
  TRACKTWITTER: ["/tracktwitter"],
  TWITTERSTATS: ["/twitterstats"],

  // Meme Commands
  MEME: ["/meme"],
  MEMESEARCH: ["/memesearch"],

  // Media Commands
  PIC: ["/pic"],
  VID: ["/vid"],
  PICSTYLE: ["/picstyle"],
  VIDLONG: ["/vidlong"],
  MEDIASTATS: ["/mediastats"],

  // Music Commands
  PLAY: ["/play"],
  SEARCH: ["/search"],
  SKIP: ["/skip"],
  QUEUE: ["/queue"],
  NOWPLAYING: ["/nowplaying"],
  PLAYLIST: ["/playlist"],

  // Fun Commands
  QUOTE: ["/quote"],
  ROAST: ["/roast"],
  TOAST: ["/toast"],
  JOKE: ["/joke"],

  // Scheduler Commands
  SCHEDULE: ["/schedule"],
  REMIND: ["/remind"],
  CANCEL: ["/cancel"],
  SCHEDULED: ["/scheduled"],

  // General Commands
  START: ["/start"],
  HELP: ["/help"],
}
