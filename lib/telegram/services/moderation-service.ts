import type { TelegramMessage, ModerationResult } from "../types"

export interface ModerationRule {
  id: string
  name: string
  type: "spam" | "flood" | "link" | "media" | "word" | "caps" | "raid" | "mention"
  enabled: boolean
  action: "warn" | "mute" | "kick" | "ban" | "delete"
  threshold?: number
  duration?: number // in seconds
  whitelist?: string[]
  blacklist?: string[]
}

export interface UserViolation {
  userId: number
  chatId: number
  type: string
  timestamp: Date
  action: string
  reason: string
}

export interface UserWarning {
  userId: number
  chatId: number
  count: number
  lastWarning: Date
  reasons: string[]
}

export interface WelcomeSettings {
  enabled: boolean
  message: string
  deleteAfter?: number
  sendPrivate?: boolean
  customButton?: { text: string; url: string }
}

export interface GroupSettings {
  chatId: number
  welcome: WelcomeSettings
  goodbye: WelcomeSettings
  antiRaid: boolean
  lockdown: boolean
  mutedUsers: Set<number>
  bannedUsers: Set<number>
  customFilters: Map<string, string>
}

export class ModerationService {
  private rules: Map<number, ModerationRule[]> = new Map() // chatId -> rules
  private userViolations: Map<string, UserViolation[]> = new Map() // userId:chatId -> violations
  private userWarnings: Map<string, UserWarning> = new Map() // userId:chatId -> warnings
  private messageHistory: Map<string, TelegramMessage[]> = new Map() // userId:chatId -> recent messages
  private rateLimits: Map<string, number[]> = new Map() // userId:chatId -> timestamps
  private groupSettings: Map<number, GroupSettings> = new Map()
  private raidDetection: Map<number, { joins: number[]; threshold: number }> = new Map()
  private botToken: string

  constructor() {
    this.botToken = process.env.TELEGRAM_BOT_TOKEN || ""
    this.initializeDefaultRules()
    this.startRaidMonitoring()
  }

  private startRaidMonitoring() {
    setInterval(() => {
      this.cleanupRaidDetection()
    }, 60000) // Clean up every minute
  }

  private cleanupRaidDetection() {
    const now = Date.now()
    const fiveMinutesAgo = now - 5 * 60 * 1000

    for (const [chatId, data] of this.raidDetection) {
      data.joins = data.joins.filter((timestamp) => timestamp > fiveMinutesAgo)
      if (data.joins.length === 0) {
        this.raidDetection.delete(chatId)
      }
    }
  }

  async checkMessage(message: TelegramMessage): Promise<ModerationResult> {
    const chatId = message.chat.id
    const userId = message.from?.id
    const text = message.text || ""

    if (!userId || message.chat.type === "private") {
      return { shouldDelete: false }
    }

    const settings = this.getGroupSettings(chatId)
    if (settings.lockdown) {
      return {
        shouldDelete: true,
        warning: "Group is in lockdown mode. Only admins can send messages.",
      }
    }

    if (settings.mutedUsers.has(userId)) {
      return { shouldDelete: true }
    }

    const rules = this.getRules(chatId)
    const userKey = `${userId}:${chatId}`

    // Update message history
    this.updateMessageHistory(userKey, message)

    const customFilterResult = this.checkCustomFilters(settings, text)
    if (customFilterResult) {
      return customFilterResult
    }

    // Check each rule
    for (const rule of rules) {
      if (!rule.enabled) continue

      const violation = await this.checkRule(rule, message, userKey)
      if (violation) {
        // Record violation
        this.recordViolation(userId, chatId, rule.type, rule.action, violation.reason)

        // Execute action with personality
        const result = await this.executeAction(rule, userId, chatId, violation.reason)
        return result
      }
    }

    return { shouldDelete: false }
  }

  private checkCustomFilters(settings: GroupSettings, text: string): ModerationResult | null {
    for (const [trigger, response] of settings.customFilters) {
      if (text.toLowerCase().includes(trigger.toLowerCase())) {
        return {
          shouldDelete: true,
          warning: response || "Message triggered custom filter",
        }
      }
    }
    return null
  }

  async handleNewUser(chatId: number, userId: number, username?: string): Promise<void> {
    const settings = this.getGroupSettings(chatId)

    // Check for raid
    await this.checkRaidJoin(chatId, userId)

    if (settings.welcome.enabled) {
      const welcomeMessage = this.formatWelcomeMessage(settings.welcome.message, username || "User")

      try {
        if (settings.welcome.sendPrivate) {
          await this.sendPrivateMessage(userId, welcomeMessage)
        } else {
          const messageId = await this.sendMessage(chatId, welcomeMessage)

          if (settings.welcome.deleteAfter && messageId) {
            setTimeout(() => {
              this.deleteMessage(chatId, messageId)
            }, settings.welcome.deleteAfter * 1000)
          }
        }
      } catch (error) {
        console.error("[v0] Welcome message error:", error)
      }
    }
  }

  private async checkRaidJoin(chatId: number, userId: number) {
    const now = Date.now()
    const raidData = this.raidDetection.get(chatId) || { joins: [], threshold: 10 }

    raidData.joins.push(now)

    // Remove joins older than 5 minutes
    const fiveMinutesAgo = now - 5 * 60 * 1000
    raidData.joins = raidData.joins.filter((timestamp) => timestamp > fiveMinutesAgo)

    this.raidDetection.set(chatId, raidData)

    // Check if raid threshold exceeded
    if (raidData.joins.length >= raidData.threshold) {
      await this.activateRaidProtection(chatId)
    }
  }

  private async activateRaidProtection(chatId: number) {
    const settings = this.getGroupSettings(chatId)
    settings.lockdown = true

    await this.sendMessage(
      chatId,
      "🚨 RAID DETECTED! 🚨\n\nLockdown mode activated. Only admins can send messages.\nUse /unlock to disable lockdown mode.",
    )

    console.log(`[v0] Raid protection activated for chat ${chatId}`)
  }

  async handleUserLeft(chatId: number, userId: number, username?: string): Promise<void> {
    const settings = this.getGroupSettings(chatId)

    if (settings.goodbye.enabled) {
      const goodbyeMessage = this.formatWelcomeMessage(settings.goodbye.message, username || "User")

      try {
        const messageId = await this.sendMessage(chatId, goodbyeMessage)

        if (settings.goodbye.deleteAfter && messageId) {
          setTimeout(() => {
            this.deleteMessage(chatId, messageId)
          }, settings.goodbye.deleteAfter * 1000)
        }
      } catch (error) {
        console.error("[v0] Goodbye message error:", error)
      }
    }
  }

  private formatWelcomeMessage(template: string, username: string): string {
    return template.replace(/{user}/g, username).replace(/{mention}/g, `@${username}`)
  }

  async handleModerationCommand(message: TelegramMessage): Promise<string> {
    const text = message.text || ""
    const parts = text.split(" ")
    const command = parts[0].toLowerCase()
    const chatId = message.chat.id
    const adminId = message.from?.id

    if (!adminId) return "Invalid command"

    switch (command) {
      case "/warn":
        return await this.handleWarnCommand(parts, chatId, adminId, message)
      case "/mute":
        return await this.handleMuteCommand(parts, chatId, adminId, message)
      case "/ban":
        return await this.handleBanCommand(parts, chatId, adminId, message)
      case "/kick":
        return await this.handleKickCommand(parts, chatId, adminId, message)
      case "/unwarn":
        return await this.handleUnwarnCommand(parts, chatId, adminId)
      case "/unmute":
        return await this.handleUnmuteCommand(parts, chatId, adminId)
      case "/unban":
        return await this.handleUnbanCommand(parts, chatId, adminId)
      case "/lock":
        return await this.handleLockCommand(parts, chatId, adminId)
      case "/unlock":
        return await this.handleUnlockCommand(chatId, adminId)
      case "/welcome":
        return await this.handleWelcomeCommand(parts, chatId, adminId)
      case "/goodbye":
        return await this.handleGoodbyeCommand(parts, chatId, adminId)
      case "/filter":
        return await this.handleFilterCommand(parts, chatId, adminId)
      case "/unfilter":
        return await this.handleUnfilterCommand(parts, chatId, adminId)
      case "/filters":
        return await this.handleFiltersCommand(chatId)
      case "/rules":
        return await this.handleRulesCommand(chatId)
      case "/setrules":
        return await this.handleSetRulesCommand(parts, chatId, adminId)
      default:
        return "Unknown moderation command"
    }
  }

  private async handleLockCommand(parts: string[], chatId: number, adminId: number): Promise<string> {
    const settings = this.getGroupSettings(chatId)
    settings.lockdown = true

    const reason = parts.slice(1).join(" ") || "Manual lockdown activated"
    await this.sendMessage(chatId, `🔒 Group locked. Reason: ${reason}\n\nOnly admins can send messages.`)

    return "Group locked successfully"
  }

  private async handleUnlockCommand(chatId: number, adminId: number): Promise<string> {
    const settings = this.getGroupSettings(chatId)
    settings.lockdown = false

    await this.sendMessage(chatId, "🔓 Group unlocked. Normal chat resumed.")
    return "Group unlocked successfully"
  }

  private async handleWelcomeCommand(parts: string[], chatId: number, adminId: number): Promise<string> {
    const settings = this.getGroupSettings(chatId)

    if (parts.length === 1) {
      return `Welcome message: ${settings.welcome.enabled ? "Enabled" : "Disabled"}\nMessage: ${settings.welcome.message}`
    }

    const subcommand = parts[1].toLowerCase()

    switch (subcommand) {
      case "on":
        settings.welcome.enabled = true
        return "Welcome messages enabled"
      case "off":
        settings.welcome.enabled = false
        return "Welcome messages disabled"
      case "set":
        const message = parts.slice(2).join(" ")
        if (message) {
          settings.welcome.message = message
          return "Welcome message updated"
        }
        return "Please provide a welcome message"
      default:
        return "Usage: /welcome [on|off|set <message>]"
    }
  }

  private async handleGoodbyeCommand(parts: string[], chatId: number, adminId: number): Promise<string> {
    const settings = this.getGroupSettings(chatId)

    if (parts.length === 1) {
      return `Goodbye message: ${settings.goodbye.enabled ? "Enabled" : "Disabled"}\nMessage: ${settings.goodbye.message}`
    }

    const subcommand = parts[1].toLowerCase()

    switch (subcommand) {
      case "on":
        settings.goodbye.enabled = true
        return "Goodbye messages enabled"
      case "off":
        settings.goodbye.enabled = false
        return "Goodbye messages disabled"
      case "set":
        const message = parts.slice(2).join(" ")
        if (message) {
          settings.goodbye.message = message
          return "Goodbye message updated"
        }
        return "Please provide a goodbye message"
      default:
        return "Usage: /goodbye [on|off|set <message>]"
    }
  }

  private async handleFilterCommand(parts: string[], chatId: number, adminId: number): Promise<string> {
    if (parts.length < 3) {
      return "Usage: /filter <trigger> <response>"
    }

    const trigger = parts[1]
    const response = parts.slice(2).join(" ")

    const settings = this.getGroupSettings(chatId)
    settings.customFilters.set(trigger, response)

    return `Filter added: "${trigger}" -> "${response}"`
  }

  private async handleUnfilterCommand(parts: string[], chatId: number, adminId: number): Promise<string> {
    if (parts.length < 2) {
      return "Usage: /unfilter <trigger>"
    }

    const trigger = parts[1]
    const settings = this.getGroupSettings(chatId)

    if (settings.customFilters.delete(trigger)) {
      return `Filter removed: "${trigger}"`
    }

    return `Filter not found: "${trigger}"`
  }

  private async handleFiltersCommand(chatId: number): Promise<string> {
    const settings = this.getGroupSettings(chatId)

    if (settings.customFilters.size === 0) {
      return "No custom filters set"
    }

    let message = "🔍 **Custom Filters:**\n\n"
    for (const [trigger, response] of settings.customFilters) {
      message += `• "${trigger}" -> "${response}"\n`
    }

    return message
  }

  private async handleRulesCommand(chatId: number): Promise<string> {
    const rules = this.getRules(chatId)
    const activeRules = rules.filter((rule) => rule.enabled)

    if (activeRules.length === 0) {
      return "No active moderation rules"
    }

    let message = "📋 **Group Rules:**\n\n"
    activeRules.forEach((rule, index) => {
      message += `${index + 1}. ${rule.name} - ${rule.action} action\n`
    })

    message += "\nBe respectful and follow the rules. Violations will result in warnings or restrictions."

    return message
  }

  private async handleSetRulesCommand(parts: string[], chatId: number, adminId: number): Promise<string> {
    if (parts.length < 2) {
      return "Usage: /setrules <rules text>"
    }

    const rulesText = parts.slice(1).join(" ")
    // In a real implementation, you would store custom rules text

    return "Group rules updated"
  }

  private getGroupSettings(chatId: number): GroupSettings {
    if (!this.groupSettings.has(chatId)) {
      this.groupSettings.set(chatId, {
        chatId,
        welcome: {
          enabled: false,
          message: "Welcome {user} to the group! Please read the rules and be respectful.",
        },
        goodbye: {
          enabled: false,
          message: "Goodbye {user}! Thanks for being part of our community.",
        },
        antiRaid: true,
        lockdown: false,
        mutedUsers: new Set(),
        bannedUsers: new Set(),
        customFilters: new Map(),
      })
    }

    return this.groupSettings.get(chatId)!
  }

  getRules(chatId: number): ModerationRule[] {
    return this.rules.get(chatId) || this.getDefaultRules()
  }

  setRules(chatId: number, rules: ModerationRule[]): void {
    this.rules.set(chatId, rules)
  }

  addRule(chatId: number, rule: ModerationRule): void {
    const rules = this.getRules(chatId)
    rules.push(rule)
    this.setRules(chatId, rules)
  }

  removeRule(chatId: number, ruleId: string): boolean {
    const rules = this.getRules(chatId)
    const index = rules.findIndex((r) => r.id === ruleId)
    if (index !== -1) {
      rules.splice(index, 1)
      this.setRules(chatId, rules)
      return true
    }
    return false
  }

  getUserViolations(userId: number, chatId: number): UserViolation[] {
    const userKey = `${userId}:${chatId}`
    return this.userViolations.get(userKey) || []
  }

  getUserWarnings(userId: number, chatId: number): UserWarning | null {
    const userKey = `${userId}:${chatId}`
    return this.userWarnings.get(userKey) || null
  }

  clearUserWarnings(userId: number, chatId: number): void {
    const userKey = `${userId}:${chatId}`
    this.userWarnings.delete(userKey)
  }

  private async checkRule(
    rule: ModerationRule,
    message: TelegramMessage,
    userKey: string,
  ): Promise<{ reason: string } | null> {
    const text = message.text || ""
    const userId = message.from?.id!

    switch (rule.type) {
      case "spam":
        return this.checkSpamRule(rule, message, userKey)
      case "flood":
        return this.checkFloodRule(rule, message, userKey)
      case "link":
        return this.checkLinkRule(rule, text)
      case "media":
        return this.checkMediaRule(rule, message)
      case "word":
        return this.checkWordRule(rule, text)
      case "caps":
        return this.checkCapsRule(rule, text)
      case "mention":
        return this.checkMentionRule(rule, text)
      case "raid":
        return this.checkRaidRule(rule, message)
      default:
        return null
    }
  }

  private checkMentionRule(rule: ModerationRule, text: string): { reason: string } | null {
    const mentionCount = (text.match(/@\w+/g) || []).length

    if (mentionCount > (rule.threshold || 3)) {
      return { reason: `Excessive mentions: ${mentionCount} mentions detected` }
    }

    return null
  }

  private checkRaidRule(rule: ModerationRule, message: TelegramMessage): { reason: string } | null {
    // This would be triggered by the raid detection system
    return null
  }

  private checkSpamRule(rule: ModerationRule, message: TelegramMessage, userKey: string): { reason: string } | null {
    const text = message.text || ""

    // Check for repeated messages
    const history = this.messageHistory.get(userKey) || []
    const recentMessages = history.slice(-5) // Last 5 messages
    const duplicates = recentMessages.filter((msg) => msg.text === text).length

    if (duplicates >= (rule.threshold || 3)) {
      return { reason: "Repeated message spam detected" }
    }

    // Check for common spam patterns
    const spamPatterns = [
      /(.)\1{10,}/, // Repeated characters
      /[A-Z]{20,}/, // Too many caps
      /(https?:\/\/[^\s]+.*){3,}/, // Multiple links
    ]

    for (const pattern of spamPatterns) {
      if (pattern.test(text)) {
        return { reason: "Spam pattern detected" }
      }
    }

    return null
  }

  private checkFloodRule(rule: ModerationRule, message: TelegramMessage, userKey: string): { reason: string } | null {
    const now = Date.now()
    const timeWindow = 60 * 1000 // 1 minute
    const maxMessages = rule.threshold || 5

    // Get recent message timestamps
    let timestamps = this.rateLimits.get(userKey) || []

    // Remove old timestamps
    timestamps = timestamps.filter((ts) => now - ts < timeWindow)

    // Add current timestamp
    timestamps.push(now)
    this.rateLimits.set(userKey, timestamps)

    if (timestamps.length > maxMessages) {
      return { reason: `Flood detected: ${timestamps.length} messages in 1 minute` }
    }

    return null
  }

  private checkLinkRule(rule: ModerationRule, text: string): { reason: string } | null {
    const linkPattern = /(https?:\/\/[^\s]+|www\.[^\s]+|[^\s]+\.[a-z]{2,})/i

    if (linkPattern.test(text)) {
      // Check whitelist
      if (rule.whitelist) {
        const isWhitelisted = rule.whitelist.some((domain) => text.includes(domain))
        if (isWhitelisted) return null
      }

      // Check blacklist
      if (rule.blacklist) {
        const isBlacklisted = rule.blacklist.some((domain) => text.includes(domain))
        if (isBlacklisted) {
          return { reason: "Blacklisted link detected" }
        }
      }

      return { reason: "Unauthorized link detected" }
    }

    return null
  }

  private checkMediaRule(rule: ModerationRule, message: TelegramMessage): { reason: string } | null {
    const hasMedia =
      !!(message as any).photo || !!(message as any).video || !!(message as any).document || !!(message as any).sticker

    if (hasMedia) {
      return { reason: "Media content not allowed" }
    }

    return null
  }

  private checkWordRule(rule: ModerationRule, text: string): { reason: string } | null {
    if (!rule.blacklist) return null

    const lowerText = text.toLowerCase()

    for (const word of rule.blacklist) {
      if (lowerText.includes(word.toLowerCase())) {
        return { reason: `Prohibited word detected: ${word}` }
      }
    }

    return null
  }

  private checkCapsRule(rule: ModerationRule, text: string): { reason: string } | null {
    if (text.length < 10) return null // Ignore short messages

    const capsCount = (text.match(/[A-Z]/g) || []).length
    const capsPercentage = (capsCount / text.length) * 100

    if (capsPercentage > (rule.threshold || 70)) {
      return { reason: `Excessive caps usage: ${capsPercentage.toFixed(1)}%` }
    }

    return null
  }

  private async executeAction(
    rule: ModerationRule,
    userId: number,
    chatId: number,
    reason: string,
  ): Promise<ModerationResult> {
    const userKey = `${userId}:${chatId}`

    const personalityResponses = {
      warn: [
        "Alright, that's a warning. Keep it up and we'll have problems.",
        "Warning issued. Don't make me do this again.",
        "Consider this your friendly neighborhood warning.",
        "That's strike one. Two more and you're out.",
      ],
      mute: [
        "Time for a timeout. Think about what you did.",
        "Muted. Sometimes silence is golden.",
        "You've been silenced. Use this time to reflect.",
        "Mute button activated. Maybe you'll learn something.",
      ],
      kick: [
        "Kicked. Don't let the door hit you on the way out.",
        "You've been shown the exit. Goodbye.",
        "Kicked from the group. Hope you learned something.",
        "Boot applied. See you later.",
      ],
      ban: [
        "Banned. That's what happens when you don't listen.",
        "Permanent vacation from this group. Enjoy.",
        "Banned hammer has spoken. You're done here.",
        "That's a ban. Should have followed the rules.",
      ],
    }

    switch (rule.action) {
      case "delete":
        return { shouldDelete: true }

      case "warn":
        this.addWarning(userKey, reason)
        const warnings = this.userWarnings.get(userKey)
        const warningCount = warnings?.count || 0

        if (warningCount >= 3) {
          // Auto-mute after 3 warnings
          const muteResponse = personalityResponses.mute[Math.floor(Math.random() * personalityResponses.mute.length)]
          return {
            shouldDelete: true,
            warning: `${muteResponse} (3 warnings reached)`,
            action: "mute",
          }
        }

        const warnResponse = personalityResponses.warn[Math.floor(Math.random() * personalityResponses.warn.length)]
        return {
          shouldDelete: true,
          warning: `${warnResponse} (${warningCount}/3) - ${reason}`,
        }

      case "mute":
        const settings = this.getGroupSettings(chatId)
        settings.mutedUsers.add(userId)

        const muteResponse = personalityResponses.mute[Math.floor(Math.random() * personalityResponses.mute.length)]
        return {
          shouldDelete: true,
          warning: `${muteResponse} Reason: ${reason}`,
          action: "mute",
        }

      case "kick":
        const kickResponse = personalityResponses.kick[Math.floor(Math.random() * personalityResponses.kick.length)]
        return {
          shouldDelete: true,
          warning: `${kickResponse} Reason: ${reason}`,
          action: "kick",
        }

      case "ban":
        const banSettings = this.getGroupSettings(chatId)
        banSettings.bannedUsers.add(userId)

        const banResponse = personalityResponses.ban[Math.floor(Math.random() * personalityResponses.ban.length)]
        return {
          shouldDelete: true,
          warning: `${banResponse} Reason: ${reason}`,
          action: "ban",
        }

      default:
        return { shouldDelete: false }
    }
  }

  private addWarning(userKey: string, reason: string): void {
    const existing = this.userWarnings.get(userKey)

    if (existing) {
      existing.count++
      existing.lastWarning = new Date()
      existing.reasons.push(reason)
    } else {
      this.userWarnings.set(userKey, {
        userId: Number.parseInt(userKey.split(":")[0]),
        chatId: Number.parseInt(userKey.split(":")[1]),
        count: 1,
        lastWarning: new Date(),
        reasons: [reason],
      })
    }
  }

  private recordViolation(userId: number, chatId: number, type: string, action: string, reason: string): void {
    const userKey = `${userId}:${chatId}`
    const violations = this.userViolations.get(userKey) || []

    violations.push({
      userId,
      chatId,
      type,
      timestamp: new Date(),
      action,
      reason,
    })

    // Keep only last 50 violations
    if (violations.length > 50) {
      violations.splice(0, violations.length - 50)
    }

    this.userViolations.set(userKey, violations)
  }

  private updateMessageHistory(userKey: string, message: TelegramMessage): void {
    const history = this.messageHistory.get(userKey) || []
    history.push(message)

    // Keep only last 10 messages
    if (history.length > 10) {
      history.splice(0, history.length - 10)
    }

    this.messageHistory.set(userKey, history)
  }

  private async handleWarnCommand(
    parts: string[],
    chatId: number,
    adminId: number,
    message: TelegramMessage,
  ): Promise<string> {
    // Implementation for warn command
    const targetUser = this.extractTargetUser(parts, message)
    if (!targetUser) return "Please specify a user to warn"

    const reason = parts.slice(2).join(" ") || "No reason provided"
    const userKey = `${targetUser}:${chatId}`

    this.addWarning(userKey, reason)
    const warnings = this.userWarnings.get(userKey)

    return `User warned (${warnings?.count}/3). Reason: ${reason}`
  }

  private async handleMuteCommand(
    parts: string[],
    chatId: number,
    adminId: number,
    message: TelegramMessage,
  ): Promise<string> {
    const targetUser = this.extractTargetUser(parts, message)
    if (!targetUser) return "Please specify a user to mute"

    const duration = this.parseDuration(parts[2]) || 3600 // Default 1 hour
    const reason = parts.slice(3).join(" ") || "No reason provided"

    const settings = this.getGroupSettings(chatId)
    settings.mutedUsers.add(targetUser)

    // Auto-unmute after duration
    if (duration > 0) {
      setTimeout(() => {
        settings.mutedUsers.delete(targetUser)
      }, duration * 1000)
    }

    // In a real implementation, you would call Telegram API to restrict user
    return `User muted for ${this.formatDuration(duration)}. Reason: ${reason}`
  }

  private async handleBanCommand(
    parts: string[],
    chatId: number,
    adminId: number,
    message: TelegramMessage,
  ): Promise<string> {
    const targetUser = this.extractTargetUser(parts, message)
    if (!targetUser) return "Please specify a user to ban"

    const reason = parts.slice(2).join(" ") || "No reason provided"

    const settings = this.getGroupSettings(chatId)
    settings.bannedUsers.add(targetUser)

    // In a real implementation, you would call Telegram API to ban user
    return `User banned. Reason: ${reason}`
  }

  private async handleKickCommand(
    parts: string[],
    chatId: number,
    adminId: number,
    message: TelegramMessage,
  ): Promise<string> {
    const targetUser = this.extractTargetUser(parts, message)
    if (!targetUser) return "Please specify a user to kick"

    const reason = parts.slice(2).join(" ") || "No reason provided"

    // In a real implementation, you would call Telegram API to kick user
    return `User kicked. Reason: ${reason}`
  }

  private async handleUnwarnCommand(parts: string[], chatId: number, adminId: number): Promise<string> {
    const targetUser = this.extractTargetUser(parts)
    if (!targetUser) return "Please specify a user"

    const userKey = `${targetUser}:${chatId}`
    this.userWarnings.delete(userKey)

    return "User warnings cleared"
  }

  private async handleUnmuteCommand(parts: string[], chatId: number, adminId: number): Promise<string> {
    const targetUser = this.extractTargetUser(parts)
    if (!targetUser) return "Please specify a user to unmute"

    const settings = this.getGroupSettings(chatId)
    settings.mutedUsers.delete(targetUser)

    // In a real implementation, you would call Telegram API to unrestrict user
    return "User unmuted"
  }

  private async handleUnbanCommand(parts: string[], chatId: number, adminId: number): Promise<string> {
    const targetUser = this.extractTargetUser(parts)
    if (!targetUser) return "Please specify a user to unban"

    const settings = this.getGroupSettings(chatId)
    settings.bannedUsers.delete(targetUser)

    // In a real implementation, you would call Telegram API to unban user
    return "User unbanned"
  }

  private extractTargetUser(parts: string[], message?: TelegramMessage): number | null {
    if (parts.length < 2) return null

    // Check if replying to a message
    if (message?.reply_to_message?.from?.id) {
      return message.reply_to_message.from.id
    }

    // Check if user ID is provided
    const userId = Number.parseInt(parts[1])
    if (!isNaN(userId)) {
      return userId
    }

    // Check if username is provided (would need user database lookup)
    // For now, return null
    return null
  }

  private parseDuration(durationStr?: string): number | null {
    if (!durationStr) return null

    const match = durationStr.match(/^(\d+)([smhd])$/)
    if (!match) return null

    const value = Number.parseInt(match[1])
    const unit = match[2]

    switch (unit) {
      case "s":
        return value
      case "m":
        return value * 60
      case "h":
        return value * 3600
      case "d":
        return value * 86400
      default:
        return null
    }
  }

  private formatDuration(seconds: number): string {
    if (seconds < 60) return `${seconds} seconds`
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours`
    return `${Math.floor(seconds / 86400)} days`
  }

  private initializeDefaultRules(): void {
    // Default rules will be applied to all chats unless overridden
  }

  private getDefaultRules(): ModerationRule[] {
    return [
      {
        id: "default-spam",
        name: "Anti-Spam",
        type: "spam",
        enabled: true,
        action: "warn",
        threshold: 3,
      },
      {
        id: "default-flood",
        name: "Flood Protection",
        type: "flood",
        enabled: true,
        action: "mute",
        threshold: 5,
        duration: 300, // 5 minutes
      },
      {
        id: "default-caps",
        name: "Excessive Caps",
        type: "caps",
        enabled: true,
        action: "warn",
        threshold: 70,
      },
      {
        id: "default-mention",
        name: "Mention Spam",
        type: "mention",
        enabled: true,
        action: "warn",
        threshold: 5,
      },
      {
        id: "default-raid",
        name: "Raid Protection",
        type: "raid",
        enabled: true,
        action: "ban",
        threshold: 10,
      },
    ]
  }

  private async sendMessage(chatId: number, text: string): Promise<number | null> {
    const url = `https://api.telegram.org/bot${this.botToken}/sendMessage`

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: text,
          parse_mode: "Markdown",
        }),
      })

      const result = await response.json()
      return result.result?.message_id || null
    } catch (error) {
      console.error("[v0] Send message error:", error)
      return null
    }
  }

  private async sendPrivateMessage(userId: number, text: string): Promise<void> {
    const url = `https://api.telegram.org/bot${this.botToken}/sendMessage`

    try {
      await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: userId,
          text: text,
          parse_mode: "Markdown",
        }),
      })
    } catch (error) {
      console.error("[v0] Send private message error:", error)
    }
  }

  private async deleteMessage(chatId: number, messageId: number): Promise<void> {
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
      console.error("[v0] Delete message error:", error)
    }
  }
}
