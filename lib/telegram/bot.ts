import type { TelegramUpdate, TelegramMessage } from "./types"
import { AIService } from "./services/ai-service"
import { ModerationService } from "./services/moderation-service"
import { AdminService } from "./services/admin-service"
import { MediaService } from "./services/media-service"
import { CryptoService } from "./services/crypto-service"
import { BlockchainService } from "./services/blockchain-service"
import { MusicService } from "./services/music-service"
import { SchedulerService } from "./services/scheduler-service"
import { TwitterService } from "./services/twitter-service"
import { MemeService } from "./services/meme-service"

export class TelegramBot {
  private aiService: AIService
  private moderationService: ModerationService
  private adminService: AdminService
  private mediaService: MediaService
  private cryptoService: CryptoService
  private blockchainService: BlockchainService
  private musicService: MusicService
  private schedulerService: SchedulerService
  private twitterService: TwitterService | null = null
  private memeService: MemeService
  private botToken: string

  constructor() {
    this.botToken = process.env.TELEGRAM_BOT_TOKEN || ""
    this.aiService = new AIService()
    this.moderationService = new ModerationService()
    this.adminService = new AdminService()
    this.mediaService = new MediaService()
    this.cryptoService = new CryptoService()
    this.blockchainService = new BlockchainService()
    this.musicService = new MusicService()
    this.schedulerService = new SchedulerService()
    this.initializeTwitterService()
    this.memeService = new MemeService()

    this.initializeBot()
  }

  private initializeTwitterService() {
    try {
      this.twitterService = new TwitterService()
    } catch (error) {
      console.warn("TwitterService initialization failed - Twitter features will be disabled:", error)
      this.twitterService = null
    }
  }

  private getTwitterService(): TwitterService | null {
    if (!this.twitterService) {
      try {
        this.twitterService = new TwitterService()
      } catch (error) {
        console.warn("TwitterService not available:", error)
        return null
      }
    }
    return this.twitterService
  }

  private async initializeBot() {
    await this.setCommandMenu()
    console.log("🚀 Telegram AI Bot initialized with command menu and ready for 24/7 operation!")
  }

  private async setCommandMenu() {
    const commands = [
      { command: "start", description: "🚀 Start the bot and see all features" },
      { command: "ai", description: "🧠 Ask the AI anything" },
      { command: "paal", description: "🤖 Same as /ai - PAAL style" },
      { command: "crypto", description: "💰 Get crypto analysis" },
      { command: "add", description: "📊 Add contract tracker" },
      { command: "blockchain", description: "⛓️ Analyze blockchain data" },
      { command: "web3", description: "🌐 Search web3 data" },
      { command: "tweet", description: "🐦 Generate Twitter posts" },
      { command: "meme", description: "😂 Generate or get memes" },
      { command: "pic", description: "🎨 Generate images" },
      { command: "vid", description: "🎬 Generate videos" },
      { command: "play", description: "🎵 Play music" },
      { command: "quote", description: "💭 Get random quotes" },
      { command: "roast", description: "🔥 Roast someone" },
      { command: "toast", description: "🥂 Toast someone" },
      { command: "joke", description: "😄 Get Little Johnny jokes" },
      { command: "train", description: "📚 Train the AI" },
      { command: "schedule", description: "⏰ Schedule messages" },
      { command: "help", description: "❓ Get full help" },
    ]

    const url = `https://api.telegram.org/bot${this.botToken}/setMyCommands`

    try {
      await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commands }),
      })
      console.log("✅ Command menu set successfully")
    } catch (error) {
      console.error("❌ Failed to set command menu:", error)
    }
  }

  async handleUpdate(update: TelegramUpdate) {
    if (update.message) {
      await this.handleMessage(update.message)
    } else if (update.callback_query) {
      await this.handleCallbackQuery(update.callback_query)
    }
  }

  private async handleMessage(message: TelegramMessage) {
    const chatId = message.chat.id
    const text = message.text || ""
    const userId = message.from?.id

    // Check if user is admin for admin commands
    const isAdmin = await this.adminService.isAdmin(chatId, userId)

    // Handle commands
    if (text.startsWith("/")) {
      await this.handleCommand(message, isAdmin)
      return
    }

    // Check moderation rules first
    const moderationResult = await this.moderationService.checkMessage(message)
    if (moderationResult.shouldDelete) {
      await this.deleteMessage(chatId, message.message_id)
      if (moderationResult.warning) {
        await this.sendMessage(chatId, moderationResult.warning)
      }
      return
    }

    // Handle AI responses for mentions or direct messages
    if (this.shouldRespondWithAI(message)) {
      await this.handleAIResponse(message)
    }
  }

  private async handleCommand(message: TelegramMessage, isAdmin: boolean) {
    const text = message.text || ""
    const chatId = message.chat.id
    const command = text.split(" ")[0].toLowerCase()
    const args = text.split(" ").slice(1)

    switch (command) {
      case "/start":
        await this.sendMessage(
          chatId,
          "🚀 **Yo! Welcome to the most sophisticated AI bot on Telegram!** 🤖\n\n" +
            "I'm your overthinking stoned genius assistant - part philosopher, part comedian, 100% honest. " +
            "No corporate BS, no fake positivity, just real talk and powerful features.\n\n" +
            "🧠 **AI Features:**\n" +
            "• `/ai` or `/paal` - Ask me anything (I use GPT-4o & Claude 3.5)\n" +
            "• `/train` - Teach me new knowledge\n" +
            "• `/model` - Switch between AI models\n\n" +
            "💰 **Crypto & Blockchain:**\n" +
            "• `/crypto <symbol>` - Honest crypto analysis\n" +
            "• `/add <contract>` - Track buys, burns & rewards\n" +
            "• `/blockchain <query>` - Analyze on-chain data\n" +
            "• `/web3 <query>` - Search web3 ecosystem\n" +
            "• `/monitor <address>` - Watch wallet activity\n\n" +
            "🐦 **Social Media:**\n" +
            "• `/tweet <prompt>` - Generate raid-style tweets\n" +
            "• `/tweetpost <text>` - Auto-post to Twitter\n" +
            "• `/tweetraid <style> <topic>` - Engagement-optimized tweets\n" +
            "• `/tracktwitter <username>` - Monitor Twitter accounts\n\n" +
            "🎨 **Media Generation:**\n" +
            "• `/pic <prompt>` - Generate images\n" +
            "• `/vid <prompt>` - Generate videos\n" +
            "• `/meme [prompt]` - Generate or get random memes\n" +
            "• `/picstyle <style> <prompt>` - Styled images\n\n" +
            "🎵 **Music Player:**\n" +
            "• `/play <song>` - Play from YouTube/Spotify\n" +
            "• `/search <song>` - Search for music\n" +
            "• `/queue` - Show music queue\n" +
            "• `/skip` - Skip current song\n\n" +
            "😄 **Fun & Social:**\n" +
            "• `/quote` - Random famous quotes\n" +
            "• `/roast` - Comical roasts\n" +
            "• `/toast` - Compliments\n" +
            "• `/joke` - Little Johnny jokes\n\n" +
            "⏰ **Scheduling:**\n" +
            "• `/schedule <time> <message>` - Schedule messages\n" +
            "• `/remind <minutes> <text>` - Set reminders\n\n" +
            "🛡️ **Group Management:**\n" +
            "• Advanced spam protection\n" +
            "• Smart moderation with personality\n" +
            "• Admin tools for group management\n\n" +
            "**Real talk:** I'm running 24/7 with live data - no mock responses, no downtime. " +
            "I track blockchain data across multiple chains, generate content with multiple AI models, " +
            "and maintain my honest, no-bullshit personality in every interaction.\n\n" +
            "Ready to dive in? Try `/help` for detailed commands or just start chatting! 🌿✨",
          { parse_mode: "Markdown" },
        )
        break

      case "/ai":
      case "/paal":
        const query = text.substring(command.length).trim()
        if (query) {
          await this.handleAIResponse(message, query)
        } else {
          await this.sendMessage(chatId, "Please provide a question after the command.")
        }
        break

      case "/crypto":
        const symbol = text.split(" ")[1]
        if (symbol) {
          await this.handleCryptoQuery(chatId, symbol)
        } else {
          await this.sendMessage(chatId, "Please provide a crypto symbol. Example: /crypto BTC")
        }
        break

      case "/promote":
      case "/demote":
      case "/adminlist":
        if (isAdmin) {
          await this.adminService.handleAdminCommand(message)
        } else {
          await this.sendMessage(chatId, "You need admin privileges to use this command.")
        }
        break

      case "/warn":
      case "/mute":
      case "/ban":
        if (isAdmin) {
          await this.moderationService.handleModerationCommand(message)
        } else {
          await this.sendMessage(chatId, "You need admin privileges to use this command.")
        }
        break

      case "/train":
        const knowledge = args.join(" ")
        if (knowledge && message.from?.id) {
          const response = await this.aiService.addKnowledge(message.from.id, knowledge)
          await this.sendMessage(chatId, response)
        } else {
          await this.sendMessage(chatId, "What should I learn? /train <your knowledge>")
        }
        break

      case "/model":
        const modelName = args[0] as "gpt-4o" | "claude-3.5"
        if (modelName && ["gpt-4o", "claude-3.5"].includes(modelName)) {
          const response = await this.aiService.switchModel(modelName)
          await this.sendMessage(chatId, response)
        } else {
          await this.sendMessage(
            chatId,
            `Current model: ${this.aiService.getCurrentModel()}\n\nSwitch with: /model gpt-4o or /model claude-3.5`,
          )
        }
        break

      case "/blockchain":
        const blockchainQuery = args.join(" ")
        if (blockchainQuery) {
          await this.sendChatAction(chatId, "typing")
          const analysis = await this.blockchainService.analyzeBlockchainData(blockchainQuery)
          await this.sendMessage(chatId, analysis, { parse_mode: "Markdown" })
        } else {
          await this.sendMessage(chatId, "What blockchain data should I analyze? /blockchain <your query>")
        }
        break

      case "/web3":
        const web3Query = args.join(" ")
        if (web3Query) {
          await this.sendChatAction(chatId, "typing")
          const results = await this.blockchainService.searchWeb3(web3Query)
          await this.sendMessage(chatId, results, { parse_mode: "Markdown" })
        } else {
          await this.sendMessage(chatId, "What should I search in web3? /web3 <your query>")
        }
        break

      case "/monitor":
        if (args.length >= 2) {
          const [address, chain, alias] = args
          const response = await this.blockchainService.addAddressMonitor(chatId, address, chain, alias)
          await this.sendMessage(chatId, response)
        } else {
          await this.sendMessage(
            chatId,
            "Usage: /monitor <address> <chain> [alias]\n\n" + "Example: /monitor 0x123... ethereum MyWallet",
          )
        }
        break

      case "/unmonitor":
        if (args.length >= 2) {
          const [address, chain] = args
          const response = await this.blockchainService.removeAddressMonitor(chatId, address, chain)
          await this.sendMessage(chatId, response)
        } else {
          await this.sendMessage(chatId, "Usage: /unmonitor <address> <chain>")
        }
        break

      case "/monitored":
        const monitoredAddresses = await this.blockchainService.getMonitoredAddresses(chatId)
        if (monitoredAddresses.length === 0) {
          await this.sendMessage(chatId, "No addresses being monitored. Use /monitor to add some!")
        } else {
          let message = "🔍 *Monitored Addresses:*\n\n"
          monitoredAddresses.forEach((monitor, index) => {
            const alias = monitor.alias || `${monitor.address.substr(0, 6)}...${monitor.address.substr(-4)}`
            message += `${index + 1}. ${alias}\n`
            message += `   Chain: ${monitor.chain}\n`
            message += `   Min Value: ${monitor.minValue} ETH\n`
            message += `   Status: ${monitor.isActive ? "🟢 Active" : "🔴 Paused"}\n\n`
          })
          await this.sendMessage(chatId, message, { parse_mode: "Markdown" })
        }
        break

      case "/stats":
        if (message.from?.id) {
          const stats = this.aiService.getKnowledgeStats(message.from.id)
          await this.sendMessage(chatId, stats)
        }
        break

      case "/help":
        await this.sendHelpMessage(chatId, isAdmin)
        break

      case "/track":
        if (args.length >= 4) {
          const [tokenAddress, symbol, name, chain] = args
          const threshold = args[4] ? Number.parseFloat(args[4]) : 100
          const response = await this.cryptoService.addTokenTracker(
            chatId,
            tokenAddress,
            symbol,
            name,
            chain,
            threshold,
          )
          await this.sendMessage(chatId, response)
        } else {
          await this.sendMessage(
            chatId,
            "Usage: /track <token_address> <symbol> <name> <chain> [min_buy_threshold]\n\n" +
              "Example: /track 0x123... PEPE PepeCoin ethereum 500",
          )
        }
        break

      case "/untrack":
        if (args[0]) {
          const response = await this.cryptoService.removeTokenTracker(chatId, args[0])
          await this.sendMessage(chatId, response)
        } else {
          await this.sendMessage(chatId, "Usage: /untrack <symbol>")
        }
        break

      case "/tracked":
        const trackedTokens = await this.cryptoService.getTrackedTokens(chatId)
        if (trackedTokens.length === 0) {
          await this.sendMessage(chatId, "No tokens being tracked. Use /track to add some!")
        } else {
          let message = "🔍 *Tracked Tokens:*\n\n"
          trackedTokens.forEach((token, index) => {
            message += `${index + 1}. ${token.name} (${token.symbol})\n`
            message += `   Chain: ${token.chain}\n`
            message += `   Min Buy: $${token.minBuyThreshold}\n`
            message += `   Status: ${token.isActive ? "🟢 Active" : "🔴 Paused"}\n\n`
          })
          await this.sendMessage(chatId, message, { parse_mode: "Markdown" })
        }
        break

      case "/settings":
        if (args.length >= 2) {
          const [symbol, setting, value] = args
          const settings: any = {}

          if (setting === "threshold" && value) {
            settings.minBuyThreshold = Number.parseFloat(value)
          } else if (setting === "marketcap") {
            settings.showMarketCap = value === "true"
          } else if (setting === "emoji" && value) {
            settings.customEmojis = [value]
          }

          const response = await this.cryptoService.updateTrackerSettings(chatId, symbol, settings)
          await this.sendMessage(chatId, response)
        } else {
          await this.sendMessage(
            chatId,
            "Usage: /settings <symbol> <setting> <value>\n\n" +
              "Settings:\n" +
              "• threshold <amount> - Minimum buy amount in USD\n" +
              "• marketcap <true/false> - Show market cap in alerts\n" +
              "• emoji <emoji> - Custom emoji for alerts",
          )
        }
        break

      case "/pic":
        const imagePrompt = args.join(" ")
        if (imagePrompt) {
          await this.mediaService.generateImage(chatId, imagePrompt)
        } else {
          await this.sendMessage(chatId, "What should I draw? /pic <your idea>")
        }
        break

      case "/vid":
        const videoPrompt = args.join(" ")
        if (videoPrompt) {
          await this.mediaService.generateVideo(chatId, videoPrompt)
        } else {
          await this.sendMessage(chatId, "What video should I make? /vid <your idea>")
        }
        break

      case "/picstyle":
        if (args.length >= 2) {
          const style = args[0]
          const stylePrompt = args.slice(1).join(" ")
          const validStyles = ["realistic", "artistic", "anime", "cartoon", "cyberpunk", "vintage"]

          if (validStyles.includes(style)) {
            await this.mediaService.generateImageWithStyle(chatId, stylePrompt, style, "high")
          } else {
            await this.sendMessage(
              chatId,
              `Invalid style. Choose from: ${validStyles.join(", ")}\n\n` + "Usage: /picstyle <style> <prompt>",
            )
          }
        } else {
          await this.sendMessage(
            chatId,
            "Usage: /picstyle <style> <prompt>\n\n" +
              "Styles: realistic, artistic, anime, cartoon, cyberpunk, vintage\n" +
              "Example: /picstyle cyberpunk a futuristic city",
          )
        }
        break

      case "/vidlong":
        if (args.length >= 2) {
          const duration = Number.parseInt(args[0])
          const longVideoPrompt = args.slice(1).join(" ")

          if (duration >= 3 && duration <= 10) {
            await this.mediaService.generateVideoWithOptions(chatId, longVideoPrompt, duration)
          } else {
            await this.sendMessage(chatId, "Duration must be between 3-10 seconds")
          }
        } else {
          await this.sendMessage(
            chatId,
            "Usage: /vidlong <duration> <prompt>\n\n" + "Example: /vidlong 8 a cat playing with a ball",
          )
        }
        break

      case "/mediastats":
        const stats = await this.mediaService.getGenerationStats(chatId)
        await this.sendMessage(chatId, stats, { parse_mode: "Markdown" })
        break

      case "/add":
        if (args[0]) {
          const contractAddress = args[0]
          const chain = args[1] || "ethereum"

          await this.sendChatAction(chatId, "typing")

          const tokenInfo = await this.blockchainService.getTokenInfo(contractAddress, chain)

          if (tokenInfo) {
            const response = await this.cryptoService.addTokenTracker(
              chatId,
              contractAddress,
              tokenInfo.symbol,
              tokenInfo.name,
              chain,
              100, // Default threshold
            )

            await this.sendMessage(
              chatId,
              `🎯 **Contract Added Successfully!**\n\n` +
                `📝 **Token:** ${tokenInfo.name} (${tokenInfo.symbol})\n` +
                `📍 **Address:** \`${contractAddress}\`\n` +
                `⛓️ **Chain:** ${chain}\n` +
                `💰 **Min Buy Alert:** $100\n\n` +
                `I'll now track all buys for this token across all liquidity pairs and report burns, rewards, and whale movements. 🐋\n\n` +
                `${response}`,
              { parse_mode: "Markdown" },
            )
          } else {
            await this.sendMessage(
              chatId,
              `Couldn't find token info for that contract address. Double-check it's valid and on the right chain.\n\n` +
                `Usage: /add <contract_address> [chain]\n` +
                `Supported chains: ethereum, bsc, polygon, avalanche`,
            )
          }
        } else {
          await this.sendMessage(
            chatId,
            "Usage: /add <contract_address> [chain]\n\n" +
              "Example: /add 0x123... ethereum\n" +
              "This will track all buys, burns, and rewards for the contract.",
          )
        }
        break

      case "/play":
        const songQuery = args.join(" ")
        if (songQuery) {
          await this.sendChatAction(chatId, "typing")
          const songs = await this.musicService.searchSong(songQuery)
          if (songs.length > 0) {
            const response = await this.musicService.playSong(chatId, songs[0])
            await this.sendMessage(chatId, response)
          } else {
            await this.sendMessage(chatId, "Couldn't find that track. Maybe try something that actually exists? 🤷‍♂️")
          }
        } else {
          await this.sendMessage(chatId, "What should I play? /play <song name or artist>")
        }
        break

      case "/search":
        const searchQuery = args.join(" ")
        if (searchQuery) {
          await this.sendChatAction(chatId, "typing")
          const songs = await this.musicService.searchSong(searchQuery)
          if (songs.length > 0) {
            let message = "🎵 **Search Results:**\n\n"
            songs.slice(0, 5).forEach((song, index) => {
              message += `${index + 1}. ${song.title} - ${song.artist}\n`
              message += `   Platform: ${song.platform}\n`
              message += `   Duration: ${Math.floor(song.duration / 60)}:${(song.duration % 60).toString().padStart(2, "0")}\n\n`
            })
            message += "Use /play <song name> to play any of these."
            await this.sendMessage(chatId, message, { parse_mode: "Markdown" })
          } else {
            await this.sendMessage(chatId, "No results found. Your music taste might be too niche for the internet.")
          }
        } else {
          await this.sendMessage(chatId, "Search for what? I can't read minds... yet.")
        }
        break

      case "/skip":
        const skipResponse = await this.musicService.skipSong(chatId)
        await this.sendMessage(chatId, skipResponse)
        break

      case "/queue":
        const queueInfo = await this.musicService.getQueue(chatId)
        await this.sendMessage(chatId, queueInfo, { parse_mode: "Markdown" })
        break

      case "/nowplaying":
        const currentSong = await this.musicService.getCurrentSong(chatId)
        await this.sendMessage(chatId, currentSong)
        break

      case "/quote":
        const quotes = [
          '"The only way to do great work is to love what you do." - Steve Jobs',
          '"Life is what happens to you while you\'re busy making other plans." - John Lennon',
          '"The future belongs to those who believe in the beauty of their dreams." - Eleanor Roosevelt',
          '"It is during our darkest moments that we must focus to see the light." - Aristotle',
          '"The only impossible journey is the one you never begin." - Tony Robbins',
          '"In the end, we will remember not the words of our enemies, but the silence of our friends." - Martin Luther King Jr.',
          '"Success is not final, failure is not fatal: it is the courage to continue that counts." - Winston Churchill',
          '"The way to get started is to quit talking and begin doing." - Walt Disney',
        ]
        const randomQuote = quotes[Math.floor(Math.random() * quotes.length)]
        await this.sendMessage(
          chatId,
          `💭 ${randomQuote}\n\nReal talk though, quotes are just fancy ways of saying obvious stuff. But hey, sometimes we need the reminder.`,
        )
        break

      case "/roast":
        const targetUser = message.reply_to_message?.from || (args[0] ? { first_name: args[0] } : null)
        if (targetUser) {
          const roasts = [
            `${targetUser.first_name}, you're like a software update - nobody wants you, but we're stuck with you anyway.`,
            `${targetUser.first_name}, I'd explain it to you, but I left my crayons at home.`,
            `${targetUser.first_name}, you're proof that evolution can go in reverse.`,
            `${targetUser.first_name}, if brains were dynamite, you wouldn't have enough to blow your nose.`,
            `${targetUser.first_name}, you're like a participation trophy - everyone gets one, but nobody's proud of it.`,
          ]
          const randomRoast = roasts[Math.floor(Math.random() * roasts.length)]
          await this.sendMessage(chatId, `🔥 ${randomRoast}\n\n(Just kidding, you're alright... I think.)`)
        } else {
          await this.sendMessage(
            chatId,
            "Who am I roasting? Reply to someone or mention a name. I can't roast thin air... or can I? 🤔",
          )
        }
        break

      case "/toast":
        const toastUser = message.reply_to_message?.from || (args[0] ? { first_name: args[0] } : null)
        if (toastUser) {
          const toasts = [
            `${toastUser.first_name}, you're like a perfectly timed Little Johnny joke - unexpected but always appreciated.`,
            `${toastUser.first_name}, you bring more value to this chat than my entire knowledge base.`,
            `${toastUser.first_name}, if wisdom was weed, you'd be running the dispensary.`,
            `${toastUser.first_name}, you're the kind of person who makes AI want to be more human.`,
            `${toastUser.first_name}, you're proof that good people still exist in this chaotic world.`,
          ]
          const randomToast = toasts[Math.floor(Math.random() * toasts.length)]
          await this.sendMessage(chatId, `🥂 ${randomToast}\n\nKeep being awesome, seriously.`)
        } else {
          await this.sendMessage(chatId, "Who gets the toast? Reply to someone or mention a name. Spread the love!")
        }
        break

      case "/joke":
        const littleJohnnyJokes = [
          "Little Johnny's teacher asked, 'What's the difference between ignorance and apathy?' Johnny replied, 'I don't know and I don't care.'",
          "Teacher: 'Johnny, can you use the word 'definitely' in a sentence?' Johnny: 'Teacher, do farts have lumps in them?' Teacher: 'No Johnny, why?' Johnny: 'Then I definitely pooped my pants.'",
          "Little Johnny came home from school and his mom asked him to go to the kitchen and help his dad cook dinner. Johnny said, 'But mom, I can't cook!' His mom replied, 'Just do what your dad does.' So Johnny sat down and had a beer.",
          "Teacher: 'Johnny, what's 2+2?' Johnny: 'I don't know.' Teacher: 'Think about it, if you had 2 apples and I gave you 2 more, how many would you have?' Johnny: 'I don't know, we use Android at home.'",
          "Little Johnny came home from school and his mom asked, 'What did you learn today?' Johnny said, 'I learned that math is easy!' His mom was surprised and asked how. Johnny replied, 'The teacher said if you don't know the answer, just make something up!'",
        ]
        const randomJoke = littleJohnnyJokes[Math.floor(Math.random() * littleJohnnyJokes.length)]
        await this.sendMessage(chatId, `😂 ${randomJoke}\n\nClassic Little Johnny - that kid gets it.`)
        break

      case "/schedule":
        if (args.length >= 3 && message.from?.id) {
          const timeStr = args[0]
          const messageText = args.slice(1).join(" ")

          try {
            const scheduledTime = new Date(timeStr)
            if (isNaN(scheduledTime.getTime())) {
              throw new Error("Invalid date")
            }

            const response = await this.schedulerService.scheduleMessage(
              chatId,
              message.from.id,
              messageText,
              scheduledTime,
            )
            await this.sendMessage(chatId, response)
          } catch (error) {
            await this.sendMessage(
              chatId,
              "Invalid time format. Use ISO format like '2024-12-25T09:00:00' or try /remind for simpler scheduling.",
            )
          }
        } else {
          await this.sendMessage(
            chatId,
            "Usage: /schedule <time> <message>\n\nExample: /schedule 2024-12-25T09:00:00 Happy Christmas!",
          )
        }
        break

      case "/remind":
        if (args.length >= 2 && message.from?.id) {
          const minutes = Number.parseInt(args[0])
          const reminderText = args.slice(1).join(" ")

          if (isNaN(minutes) || minutes <= 0) {
            await this.sendMessage(chatId, "Minutes must be a positive number. I'm not a time machine.")
          } else {
            const response = await this.schedulerService.scheduleReminder(
              chatId,
              message.from.id,
              reminderText,
              minutes,
            )
            await this.sendMessage(chatId, response)
          }
        } else {
          await this.sendMessage(
            chatId,
            "Usage: /remind <minutes> <reminder text>\n\nExample: /remind 30 Check the pizza in the oven",
          )
        }
        break

      case "/cancel":
        if (args[0] && message.from?.id) {
          const response = await this.schedulerService.cancelScheduledMessage(args[0], message.from.id)
          await this.sendMessage(chatId, response)
        } else {
          await this.sendMessage(chatId, "Usage: /cancel <message_id>\n\nGet message IDs with /scheduled")
        }
        break

      case "/scheduled":
        if (message.from?.id) {
          const response = await this.schedulerService.listScheduledMessages(chatId, message.from.id)
          await this.sendMessage(chatId, response, { parse_mode: "Markdown" })
        }
        break

      case "/tweet":
        const tweetPrompt = args.join(" ")
        if (tweetPrompt) {
          const twitterService = this.getTwitterService()
          if (!twitterService) {
            await this.sendMessage(
              chatId,
              "Twitter features are not available. Please configure Twitter API credentials.",
            )
            break
          }
          await this.sendChatAction(chatId, "typing")
          const tweet = await twitterService.generateRaidTweet(tweetPrompt)
          await this.sendMessage(
            chatId,
            `🐦 **Generated Tweet:**\n\n${tweet}\n\n` +
              `Character count: ${tweet.length}/280\n\n` +
              `Ready to post? This tweet is optimized for maximum engagement and follows the raid bot style. 🚀`,
            { parse_mode: "Markdown" },
          )
        } else {
          await this.sendMessage(chatId, "What should the tweet be about? /tweet <your message>")
        }
        break

      case "/tweetpost":
        const postTweet = args.join(" ")
        if (postTweet) {
          const twitterService = this.getTwitterService()
          if (!twitterService) {
            await this.sendMessage(
              chatId,
              "Twitter features are not available. Please configure Twitter API credentials.",
            )
            break
          }
          await this.sendChatAction(chatId, "typing")
          const result = await twitterService.postTweet({ text: postTweet })
          await this.sendMessage(chatId, result)
        } else {
          await this.sendMessage(chatId, "What should I post? /tweetpost <your message>")
        }
        break

      case "/tweetraid":
        if (args.length >= 2) {
          const twitterService = this.getTwitterService()
          if (!twitterService) {
            await this.sendMessage(
              chatId,
              "Twitter features are not available. Please configure Twitter API credentials.",
            )
            break
          }
          const style = args[0] as "bullish" | "analytical" | "humorous"
          const topic = args.slice(1).join(" ")

          if (["bullish", "analytical", "humorous"].includes(style)) {
            await this.sendChatAction(chatId, "typing")
            const tweet = await twitterService.generateEngagementTweet(topic, style)
            await this.sendMessage(
              chatId,
              `🎯 **${style.toUpperCase()} Tweet Generated:**\n\n${tweet}\n\n` +
                `This is designed for maximum ${style} engagement. Ready to raid? 🚀`,
              { parse_mode: "Markdown" },
            )
          } else {
            await this.sendMessage(
              chatId,
              "Invalid style. Choose: bullish, analytical, or humorous\n\n" + "Usage: /tweetraid <style> <topic>",
            )
          }
        } else {
          await this.sendMessage(
            chatId,
            "Usage: /tweetraid <style> <topic>\n\n" +
              "Styles: bullish, analytical, humorous\n" +
              "Example: /tweetraid bullish Bitcoin breaking ATH",
          )
        }
        break

      case "/tracktwitter":
        if (args[0]) {
          const twitterService = this.getTwitterService()
          if (!twitterService) {
            await this.sendMessage(
              chatId,
              "Twitter features are not available. Please configure Twitter API credentials.",
            )
            break
          }
          const username = args[0].replace("@", "")
          const response = await twitterService.trackTwitterAccount(username, chatId)
          await this.sendMessage(chatId, response)
        } else {
          await this.sendMessage(chatId, "Usage: /tracktwitter <username>\n\nExample: /tracktwitter elonmusk")
        }
        break

      case "/twitterstats":
        if (args[0]) {
          const twitterService = this.getTwitterService()
          if (!twitterService) {
            await this.sendMessage(
              chatId,
              "Twitter features are not available. Please configure Twitter API credentials.",
            )
            break
          }
          const username = args[0].replace("@", "")
          await this.sendChatAction(chatId, "typing")
          const stats = await twitterService.getAccountStats(username)
          await this.sendMessage(chatId, stats, { parse_mode: "Markdown" })
        } else {
          await this.sendMessage(chatId, "Usage: /twitterstats <username>\n\nExample: /twitterstats elonmusk")
        }
        break

      case "/meme":
        const memePrompt = args.join(" ")
        if (memePrompt) {
          await this.sendChatAction(chatId, "upload_photo")
          const meme = await this.memeService.generateMeme(memePrompt)
          await this.sendMessage(chatId, meme, { parse_mode: "Markdown" })
        } else {
          await this.sendChatAction(chatId, "typing")
          const randomMeme = await this.memeService.getRandomMeme()
          await this.sendMessage(chatId, randomMeme, { parse_mode: "Markdown" })
        }
        break

      case "/memesearch":
        const memeSearchQuery = args.join(" ")
        if (memeSearchQuery) {
          await this.sendChatAction(chatId, "typing")
          const searchResult = await this.memeService.searchMemes(memeSearchQuery)
          await this.sendMessage(chatId, searchResult, { parse_mode: "Markdown" })
        } else {
          await this.sendMessage(chatId, "What memes should I search for? /memesearch <topic>")
        }
        break

      default:
        // Unknown command - ignore silently
        break
    }
  }

  private shouldRespondWithAI(message: TelegramMessage): boolean {
    return message.chat.type === "private" || (message.text && message.text.includes("@" + process.env.BOT_USERNAME))
  }

  private async handleAIResponse(message: TelegramMessage, customQuery?: string) {
    const chatId = message.chat.id
    const query = customQuery || message.text || ""

    try {
      await this.sendChatAction(chatId, "typing")

      const response = await this.aiService.generateResponse(query, {
        userId: message.from?.id,
        chatId: chatId,
        messageId: message.message_id,
      })

      await this.sendMessage(chatId, response, {
        reply_to_message_id: message.message_id,
      })
    } catch (error) {
      console.error("AI response error:", error)
      await this.sendMessage(chatId, "Sorry, I encountered an error processing your request.")
    }
  }

  private async handleCryptoQuery(chatId: number, symbol: string) {
    try {
      await this.sendChatAction(chatId, "typing")
      const analysis = await this.cryptoService.getAdvancedCryptoAnalysis(symbol)
      await this.sendMessage(chatId, analysis, { parse_mode: "Markdown" })
    } catch (error) {
      console.error("Crypto query error:", error)
      await this.sendMessage(chatId, `Sorry, I couldn't find information for ${symbol.toUpperCase()}.`)
    }
  }

  private async sendHelpMessage(chatId: number, isAdmin: boolean) {
    let helpText = `🤖 *AI Telegram Bot Help*\n\n`

    helpText += `*AI Commands:*\n`
    helpText += `• /ai <question> - Ask me anything\n`
    helpText += `• /crypto <symbol> - Get cryptocurrency information\n\n`

    if (isAdmin) {
      helpText += `*Admin Commands:*\n`
      helpText += `• /promote <user> - Promote user to admin\n`
      helpText += `• /demote <user> - Remove admin privileges\n`
      helpText += `• /adminlist - List all admins\n`
      helpText += `• /warn <user> - Warn a user\n`
      helpText += `• /mute <user> - Mute a user\n`
      helpText += `• /ban <user> - Ban a user\n\n`
    }

    helpText += `*Features:*\n`
    helpText += `• Multiple AI models (GPT-4o, Claude 3.5)\n`
    helpText += `• Real-time crypto data\n`
    helpText += `• Advanced spam protection\n`
    helpText += `• Automated moderation\n`

    await this.sendMessage(chatId, helpText, { parse_mode: "Markdown" })
  }

  private async handleCallbackQuery(callbackQuery: any) {
    const chatId = callbackQuery.message.chat.id
    const data = callbackQuery.data

    await this.answerCallbackQuery(callbackQuery.id)

    // Process callback data
    // Implementation depends on specific callback handlers
  }

  private async sendMessage(chatId: number, text: string, options: any = {}) {
    const url = `https://api.telegram.org/bot${this.botToken}/sendMessage`

    const payload = {
      chat_id: chatId,
      text: text,
      ...options,
    }

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        throw new Error(`Telegram API error: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      console.error("Send message error:", error)
      throw error
    }
  }

  private async deleteMessage(chatId: number, messageId: number) {
    const url = `https://api.telegram.org/bot${this.botToken}/deleteMessage`

    try {
      await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          message_id: messageId,
        }),
      })
    } catch (error) {
      console.error("Delete message error:", error)
    }
  }

  private async sendChatAction(chatId: number, action: string) {
    const url = `https://api.telegram.org/bot${this.botToken}/sendChatAction`

    try {
      await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          action: action,
        }),
      })
    } catch (error) {
      console.error("Send chat action error:", error)
    }
  }

  private async answerCallbackQuery(callbackQueryId: string, text?: string) {
    const url = `https://api.telegram.org/bot${this.botToken}/answerCallbackQuery`

    try {
      await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          callback_query_id: callbackQueryId,
          text: text,
        }),
      })
    } catch (error) {
      console.error("Answer callback query error:", error)
    }
  }
}
