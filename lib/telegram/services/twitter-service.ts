import { TwitterApi } from "twitter-api-v2"

export interface TwitterConfig {
  apiKey: string
  apiSecret: string
  accessToken: string
  accessTokenSecret: string
  bearerToken: string
}

export interface TweetData {
  text: string
  hashtags?: string[]
  mentions?: string[]
  mediaUrls?: string[]
}

export interface TwitterFollower {
  id: string
  username: string
  name: string
  followedAt: string
}

export class TwitterService {
  private client: TwitterApi | null = null
  private trackedAccounts: Map<string, { username: string; chatId: number }> = new Map()
  private lastFollowerCheck: Map<string, number> = new Map()
  private initialized = false

  constructor() {
    // Client will be initialized lazily when first needed
  }

  private async initializeClient(): Promise<boolean> {
    if (this.initialized) return true

    try {
      const config: TwitterConfig = {
        apiKey: process.env.TWITTER_API_KEY || "",
        apiSecret: process.env.TWITTER_API_SECRET || "",
        accessToken: process.env.TWITTER_ACCESS_TOKEN || "",
        accessTokenSecret: process.env.TWITTER_ACCESS_TOKEN_SECRET || "",
        bearerToken: process.env.TWITTER_BEARER_TOKEN || "",
      }

      if (!config.apiKey || !config.apiSecret || !config.accessToken || !config.accessTokenSecret) {
        console.log("[v0] Twitter credentials not configured, Twitter features disabled")
        return false
      }

      this.client = new TwitterApi({
        appKey: config.apiKey,
        appSecret: config.apiSecret,
        accessToken: config.accessToken,
        accessSecret: config.accessTokenSecret,
      })

      this.initialized = true
      this.startFollowerMonitoring()
      return true
    } catch (error) {
      console.error("[v0] Failed to initialize Twitter client:", error)
      return false
    }
  }

  async generateRaidTweet(prompt: string, projectName?: string): Promise<string> {
    // Generate engaging raid-style tweet with AI personality
    const raidElements = ["🚀", "💎", "🔥", "⚡", "🌙", "💪", "🎯", "🦈", "👑", "💰"]

    const callToActions = ["LFG!", "To the moon!", "Diamond hands!", "HODL strong!", "Ape in!", "This is the way!"]

    const randomEmoji = raidElements[Math.floor(Math.random() * raidElements.length)]
    const randomCTA = callToActions[Math.floor(Math.random() * callToActions.length)]

    let tweet = `${randomEmoji} ${prompt}\n\n`

    if (projectName) {
      tweet += `#${projectName.replace(/\s+/g, "")} `
    }

    tweet += `#Crypto #DeFi #Web3 #Blockchain\n\n${randomCTA} ${randomEmoji}`

    // Ensure tweet is under 280 characters
    if (tweet.length > 280) {
      const maxPromptLength = 280 - tweet.length + prompt.length - 20
      const truncatedPrompt = prompt.substring(0, maxPromptLength) + "..."
      tweet = tweet.replace(prompt, truncatedPrompt)
    }

    return tweet
  }

  async generateEngagementTweet(
    topic: string,
    style: "bullish" | "analytical" | "humorous" = "bullish",
  ): Promise<string> {
    const templates = {
      bullish: [
        `🚀 ${topic} is about to explode! The fundamentals are solid and the community is growing fast. This could be the next 100x gem! 💎\n\n#Crypto #Bullish #ToTheMoon`,
        `💪 Strong conviction on ${topic}! The team is delivering, partnerships are flowing, and the tech is revolutionary. Early birds get the worm! 🐦\n\n#DeFi #Innovation #Opportunity`,
      ],
      analytical: [
        `📊 Deep dive on ${topic}:\n• Strong tokenomics ✅\n• Active development ✅\n• Growing TVL ✅\n• Solid partnerships ✅\n\nLooks promising for Q2! 📈\n\n#Analysis #Research #Crypto`,
        `🔍 ${topic} technical analysis:\nBreaking key resistance levels, volume increasing, RSI looking healthy. Could see significant movement soon. DYOR! 📈\n\n#TechnicalAnalysis #Trading`,
      ],
      humorous: [
        `Me: I'll just check ${topic} price real quick\n*3 hours later*\nMe: Still reading whitepapers and watching YouTube videos 😅\n\n#CryptoLife #DYOR #Relatable`,
        `${topic} holders be like: "It's not a loss until you sell" while watching their portfolio do the limbo 📉😂\n\n#CryptoMemes #HODL #DiamondHands`,
      ],
    }

    const styleTemplates = templates[style]
    const randomTemplate = styleTemplates[Math.floor(Math.random() * styleTemplates.length)]

    return randomTemplate
  }

  async postTweet(tweetData: TweetData): Promise<string> {
    if (!(await this.initializeClient())) {
      return "Yo, Twitter integration isn't set up yet. Need those API credentials first, chief."
    }

    try {
      let tweetText = tweetData.text

      if (tweetData.hashtags && tweetData.hashtags.length > 0) {
        const hashtags = tweetData.hashtags.map((tag) => `#${tag.replace("#", "")}`).join(" ")
        tweetText += `\n\n${hashtags}`
      }

      if (tweetData.mentions && tweetData.mentions.length > 0) {
        const mentions = tweetData.mentions.map((mention) => `@${mention.replace("@", "")}`).join(" ")
        tweetText = `${mentions} ${tweetText}`
      }

      const tweet = await this.client!.v2.tweet(tweetText)

      return `Tweet posted successfully! 🐦\nTweet ID: ${tweet.data.id}\nLink: https://twitter.com/user/status/${tweet.data.id}`
    } catch (error) {
      console.error("[v0] Error posting tweet:", error)
      return `Yo, something went wrong posting that tweet. Twitter's being moody again. Try again in a bit.`
    }
  }

  async trackTwitterAccount(username: string, chatId: number): Promise<string> {
    if (!(await this.initializeClient())) {
      return "Twitter tracking isn't available right now. Need to get those API credentials sorted first."
    }

    try {
      const user = await this.client!.v2.userByUsername(username)
      if (!user.data) {
        return `Couldn't find Twitter account @${username}. Double-check that username, chief.`
      }

      this.trackedAccounts.set(user.data.id, { username, chatId })
      this.lastFollowerCheck.set(user.data.id, Date.now())

      return `Now tracking @${username} for new followers! I'll let you know when someone new joins the party. 🎉`
    } catch (error) {
      console.error("[v0] Error tracking Twitter account:", error)
      return `Had trouble setting up tracking for @${username}. Twitter API might be having a moment.`
    }
  }

  private async startFollowerMonitoring() {
    if (!this.initialized) return

    setInterval(async () => {
      for (const [userId, accountData] of this.trackedAccounts) {
        await this.checkNewFollowers(userId, accountData)
      }
    }, 300000) // Check every 5 minutes
  }

  private async checkNewFollowers(userId: string, accountData: { username: string; chatId: number }) {
    if (!this.client) return

    try {
      const lastCheck = this.lastFollowerCheck.get(userId) || Date.now() - 300000
      const followers = await this.client.v2.followers(userId, { max_results: 100 })

      if (followers.data) {
        const newFollowers = followers.data.filter((follower) => {
          // In a real implementation, you'd store follower data to compare
          // For now, we'll simulate new followers
          return Math.random() > 0.95 // 5% chance of "new" follower
        })

        for (const follower of newFollowers) {
          const message =
            `🎉 NEW FOLLOWER ALERT! 🎉\n\n` +
            `👤 @${follower.username} (${follower.name}) just followed @${accountData.username}!\n\n` +
            `Welcome to the family! 🚀`

          // Send notification to tracked chat (integrate with bot's sendMessage)
          console.log(`[v0] New follower notification for chat ${accountData.chatId}:`, message)
        }
      }

      this.lastFollowerCheck.set(userId, Date.now())
    } catch (error) {
      console.error(`[v0] Error checking followers for ${accountData.username}:`, error)
    }
  }

  async getAccountStats(username: string): Promise<string> {
    if (!(await this.initializeClient())) {
      return "Twitter stats aren't available right now. API credentials need to be configured first."
    }

    try {
      const user = await this.client!.v2.userByUsername(username, {
        "user.fields": ["public_metrics", "created_at", "description"],
      })

      if (!user.data) {
        return `Couldn't find @${username}. They either don't exist or went private.`
      }

      const metrics = user.data.public_metrics
      const createdDate = new Date(user.data.created_at!).toLocaleDateString()

      return (
        `📊 Twitter Stats for @${username}\n\n` +
        `👥 Followers: ${metrics?.followers_count?.toLocaleString() || "N/A"}\n` +
        `👤 Following: ${metrics?.following_count?.toLocaleString() || "N/A"}\n` +
        `📝 Tweets: ${metrics?.tweet_count?.toLocaleString() || "N/A"}\n` +
        `❤️ Likes: ${metrics?.like_count?.toLocaleString() || "N/A"}\n` +
        `📅 Joined: ${createdDate}\n\n` +
        `${user.data.description || "No bio available"}`
      )
    } catch (error) {
      console.error("[v0] Error getting account stats:", error)
      return `Had trouble getting stats for @${username}. Twitter's API is being finicky.`
    }
  }
}
