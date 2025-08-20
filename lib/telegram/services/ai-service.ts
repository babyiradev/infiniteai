import { generateText } from "ai"
import { openai } from "@ai-sdk/openai"
import { anthropic } from "@ai-sdk/anthropic"
import type { AIContext } from "../types"

export interface AIModel {
  provider: "openai" | "anthropic" | "groq"
  model: string
  name: string
}

export interface KnowledgeSource {
  id: string
  type: "text" | "url" | "file"
  content: string
  title: string
  createdAt: Date
}

export class AIService {
  private models: AIModel[] = [
    { provider: "openai", model: "gpt-4o", name: "GPT-4o" },
    { provider: "openai", model: "gpt-3.5-turbo", name: "GPT-3.5 Turbo" },
    { provider: "anthropic", model: "claude-3-5-sonnet-20241022", name: "Claude 3.5 Sonnet" },
  ]

  private currentModel: AIModel = this.models[0]
  private knowledgeBase: KnowledgeSource[] = []
  private conversationHistory: Map<number, Array<{ role: string; content: string }>> = new Map()

  constructor() {
    this.initializeKnowledgeBase()
  }

  async generateResponse(query: string, context: AIContext): Promise<string> {
    try {
      // Get conversation history for this chat
      const history = this.getConversationHistory(context.chatId)

      // Build system prompt with knowledge base
      const systemPrompt = this.buildSystemPrompt()

      // Check if this is a crypto query
      if (this.isCryptoQuery(query)) {
        return await this.handleCryptoQuery(query)
      }

      // Generate AI response
      const messages = [
        { role: "system", content: systemPrompt },
        ...history.slice(-10), // Keep last 10 messages for context
        { role: "user", content: query },
      ]

      const model = this.getModelInstance()
      const { text } = await generateText({
        model,
        messages: messages as any,
        maxTokens: 1000,
        temperature: 0.7,
      })

      // Update conversation history
      this.updateConversationHistory(context.chatId, query, text)

      return text
    } catch (error) {
      console.error("AI generation error:", error)
      throw new Error("Failed to generate AI response")
    }
  }

  async getCryptoInfo(symbol: string): Promise<string> {
    try {
      // Use AI to format crypto information
      const prompt = `Provide comprehensive information about the cryptocurrency ${symbol.toUpperCase()}. Include:
      - Current price and market cap
      - 24h price change
      - Brief description of the project
      - Key metrics and recent news
      
      Format the response in a clear, readable way for Telegram.`

      const model = this.getModelInstance()
      const { text } = await generateText({
        model,
        prompt,
        maxTokens: 800,
        temperature: 0.3,
      })

      return `🪙 *${symbol.toUpperCase()} Information*\n\n${text}`
    } catch (error) {
      console.error("Crypto info error:", error)
      throw new Error("Failed to get crypto information")
    }
  }

  async addKnowledgeSource(source: Omit<KnowledgeSource, "id" | "createdAt">): Promise<string> {
    const knowledgeSource: KnowledgeSource = {
      ...source,
      id: this.generateId(),
      createdAt: new Date(),
    }

    this.knowledgeBase.push(knowledgeSource)
    return knowledgeSource.id
  }

  async removeKnowledgeSource(id: string): Promise<boolean> {
    const index = this.knowledgeBase.findIndex((source) => source.id === id)
    if (index !== -1) {
      this.knowledgeBase.splice(index, 1)
      return true
    }
    return false
  }

  getKnowledgeBase(): KnowledgeSource[] {
    return this.knowledgeBase
  }

  setModel(modelName: string): boolean {
    const model = this.models.find((m) => m.name === modelName || m.model === modelName)
    if (model) {
      this.currentModel = model
      return true
    }
    return false
  }

  getCurrentModel(): AIModel {
    return this.currentModel
  }

  getAvailableModels(): AIModel[] {
    return this.models
  }

  clearConversationHistory(chatId: number): void {
    this.conversationHistory.delete(chatId)
  }

  private initializeKnowledgeBase(): void {
    // Add default knowledge sources
    this.knowledgeBase = [
      {
        id: "default-1",
        type: "text",
        title: "Bot Capabilities",
        content: `I am an advanced AI assistant with the following capabilities:
        - Multi-model AI responses (GPT-4o, Claude 3.5 Sonnet)
        - Real-time cryptocurrency information
        - Group moderation and admin management
        - Custom knowledge base integration
        - Spam and flood protection
        - Automated content filtering`,
        createdAt: new Date(),
      },
      {
        id: "default-2",
        type: "text",
        title: "Telegram Commands",
        content: `Available commands:
        /ai <question> - Ask me anything
        /crypto <symbol> - Get cryptocurrency information
        /help - Show help message
        /promote <user> - Promote user to admin (admin only)
        /demote <user> - Remove admin privileges (admin only)
        /warn <user> - Warn a user (admin only)
        /mute <user> - Mute a user (admin only)
        /ban <user> - Ban a user (admin only)`,
        createdAt: new Date(),
      },
    ]
  }

  private buildSystemPrompt(): string {
    const systemPrompt = `You are an advanced AI assistant for Telegram with the following characteristics:

1. You are helpful, knowledgeable, and conversational
2. You can access real-time information and have moderation capabilities
3. You respond in a friendly but professional manner
4. You keep responses concise and relevant for chat environments
5. You can handle both individual and group conversations

Knowledge Base:
${this.knowledgeBase.map((source) => `- ${source.title}: ${source.content}`).join("\n")}

Current model: ${this.currentModel.name}

Guidelines:
- Keep responses under 1000 characters when possible
- Use markdown formatting for better readability
- Be helpful and accurate
- If you don't know something, say so honestly`

    return systemPrompt
  }

  private getModelInstance() {
    switch (this.currentModel.provider) {
      case "openai":
        return openai(this.currentModel.model)
      case "anthropic":
        return anthropic(this.currentModel.model)
      default:
        return openai("gpt-4o") // fallback
    }
  }

  private isCryptoQuery(query: string): boolean {
    const cryptoKeywords = [
      "price",
      "crypto",
      "bitcoin",
      "ethereum",
      "btc",
      "eth",
      "token",
      "coin",
      "market cap",
      "trading",
    ]
    const lowerQuery = query.toLowerCase()
    return cryptoKeywords.some((keyword) => lowerQuery.includes(keyword))
  }

  private async handleCryptoQuery(query: string): Promise<string> {
    // Extract potential crypto symbol from query
    const words = query.split(" ")
    const potentialSymbol = words.find((word) => word.length >= 2 && word.length <= 6 && /^[A-Za-z]+$/.test(word))

    if (potentialSymbol) {
      return await this.getCryptoInfo(potentialSymbol)
    }

    // General crypto query
    const model = this.getModelInstance()
    const { text } = await generateText({
      model,
      prompt: `Answer this cryptocurrency-related question: ${query}
      
      Provide accurate, up-to-date information about cryptocurrencies, blockchain, or related topics.
      Keep the response informative but concise for a chat environment.`,
      maxTokens: 800,
      temperature: 0.3,
    })

    return `🪙 *Crypto Information*\n\n${text}`
  }

  private getConversationHistory(chatId: number): Array<{ role: string; content: string }> {
    return this.conversationHistory.get(chatId) || []
  }

  private updateConversationHistory(chatId: number, userMessage: string, aiResponse: string): void {
    const history = this.getConversationHistory(chatId)
    history.push({ role: "user", content: userMessage }, { role: "assistant", content: aiResponse })

    // Keep only last 20 messages (10 exchanges)
    if (history.length > 20) {
      history.splice(0, history.length - 20)
    }

    this.conversationHistory.set(chatId, history)
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36)
  }
}
