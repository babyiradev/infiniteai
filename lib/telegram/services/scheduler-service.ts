export interface ScheduledMessage {
  id: string
  chatId: number
  message: string
  scheduledTime: Date
  recurring?: {
    interval: "daily" | "weekly" | "monthly"
    endDate?: Date
  }
  createdBy: number
  isActive: boolean
}

export class SchedulerService {
  private scheduledMessages: Map<string, ScheduledMessage> = new Map()
  private timers: Map<string, NodeJS.Timeout> = new Map()

  async scheduleMessage(
    chatId: number,
    userId: number,
    message: string,
    scheduledTime: Date,
    recurring?: { interval: "daily" | "weekly" | "monthly"; endDate?: Date },
  ): Promise<string> {
    try {
      const messageId = `msg_${chatId}_${Date.now()}`

      const scheduledMsg: ScheduledMessage = {
        id: messageId,
        chatId,
        message,
        scheduledTime,
        recurring,
        createdBy: userId,
        isActive: true,
      }

      this.scheduledMessages.set(messageId, scheduledMsg)
      this.setTimer(scheduledMsg)

      const timeStr = scheduledTime.toLocaleString()
      const recurringStr = recurring ? ` (${recurring.interval})` : ""

      const responses = [
        `⏰ Alright, I'll drop that message on ${timeStr}${recurringStr}. Don't blame me if you regret it later.`,
        `📅 Scheduled for ${timeStr}${recurringStr}. I'm like your personal assistant, but with more attitude.`,
        `✅ Message locked and loaded for ${timeStr}${recurringStr}. Hope it's worth the wait.`,
      ]

      return responses[Math.floor(Math.random() * responses.length)]
    } catch (error) {
      console.error("Schedule message error:", error)
      return "❌ Something went wrong scheduling that message. Time is a flat circle, apparently."
    }
  }

  private setTimer(scheduledMsg: ScheduledMessage) {
    const now = new Date()
    const delay = scheduledMsg.scheduledTime.getTime() - now.getTime()

    if (delay <= 0) {
      // If time has passed, send immediately
      this.sendScheduledMessage(scheduledMsg)
      return
    }

    const timer = setTimeout(() => {
      this.sendScheduledMessage(scheduledMsg)
    }, delay)

    this.timers.set(scheduledMsg.id, timer)
  }

  private async sendScheduledMessage(scheduledMsg: ScheduledMessage) {
    try {
      // In a real implementation, you'd use the bot's sendMessage method
      console.log(`[SCHEDULED] Sending to ${scheduledMsg.chatId}: ${scheduledMsg.message}`)

      // Handle recurring messages
      if (scheduledMsg.recurring && scheduledMsg.isActive) {
        const nextTime = this.calculateNextTime(scheduledMsg.scheduledTime, scheduledMsg.recurring.interval)

        if (!scheduledMsg.recurring.endDate || nextTime <= scheduledMsg.recurring.endDate) {
          scheduledMsg.scheduledTime = nextTime
          this.setTimer(scheduledMsg)
        } else {
          // End date reached, deactivate
          scheduledMsg.isActive = false
        }
      } else {
        // One-time message, remove after sending
        this.scheduledMessages.delete(scheduledMsg.id)
        this.timers.delete(scheduledMsg.id)
      }
    } catch (error) {
      console.error("Send scheduled message error:", error)
    }
  }

  private calculateNextTime(currentTime: Date, interval: "daily" | "weekly" | "monthly"): Date {
    const nextTime = new Date(currentTime)

    switch (interval) {
      case "daily":
        nextTime.setDate(nextTime.getDate() + 1)
        break
      case "weekly":
        nextTime.setDate(nextTime.getDate() + 7)
        break
      case "monthly":
        nextTime.setMonth(nextTime.getMonth() + 1)
        break
    }

    return nextTime
  }

  async cancelScheduledMessage(messageId: string, userId: number): Promise<string> {
    const scheduledMsg = this.scheduledMessages.get(messageId)

    if (!scheduledMsg) {
      return "❌ Message not found. Either it doesn't exist or it already went out into the void."
    }

    if (scheduledMsg.createdBy !== userId) {
      return "❌ Nice try, but you can only cancel your own scheduled messages. I'm not running a democracy here."
    }

    // Clear timer and remove message
    const timer = this.timers.get(messageId)
    if (timer) {
      clearTimeout(timer)
      this.timers.delete(messageId)
    }

    this.scheduledMessages.delete(messageId)

    const responses = [
      "✅ Scheduled message cancelled. Crisis averted, you're welcome.",
      "🗑️ Message deleted from the timeline. Like it never happened.",
      "✅ Cancelled! Sometimes the best message is no message at all.",
    ]

    return responses[Math.floor(Math.random() * responses.length)]
  }

  async listScheduledMessages(chatId: number, userId: number): Promise<string> {
    const userMessages = Array.from(this.scheduledMessages.values()).filter(
      (msg) => msg.chatId === chatId && msg.createdBy === userId && msg.isActive,
    )

    if (userMessages.length === 0) {
      return "📭 No scheduled messages. Living in the moment, I respect that."
    }

    let message = "📅 **Your Scheduled Messages:**\n\n"

    userMessages.forEach((msg, index) => {
      const timeStr = msg.scheduledTime.toLocaleString()
      const recurringStr = msg.recurring ? ` (${msg.recurring.interval})` : ""
      const preview = msg.message.length > 50 ? msg.message.substring(0, 50) + "..." : msg.message

      message += `${index + 1}. **${timeStr}${recurringStr}**\n`
      message += `   "${preview}"\n`
      message += `   ID: \`${msg.id}\`\n\n`
    })

    message += "Use /cancel <message_id> to cancel any of these."

    return message
  }

  async scheduleReminder(chatId: number, userId: number, reminderText: string, minutes: number): Promise<string> {
    const scheduledTime = new Date(Date.now() + minutes * 60 * 1000)
    const message = `🔔 Reminder: ${reminderText}`

    return await this.scheduleMessage(chatId, userId, message, scheduledTime)
  }

  async scheduleQuote(chatId: number, userId: number, time: string): Promise<string> {
    try {
      const scheduledTime = this.parseTimeString(time)
      const message = "🎯 Daily wisdom incoming! /quote"

      return await this.scheduleMessage(chatId, userId, message, scheduledTime, {
        interval: "daily",
      })
    } catch (error) {
      return "❌ Invalid time format. Use something like '09:00' or '2:30 PM'. I'm not a time wizard."
    }
  }

  private parseTimeString(timeStr: string): Date {
    // Parse time strings like "09:00", "2:30 PM", etc.
    const now = new Date()
    const tomorrow = new Date(now)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // Simple parsing - in a real implementation, use a proper date parsing library
    const [time, period] = timeStr.split(" ")
    const [hours, minutes] = time.split(":").map(Number)

    let hour24 = hours
    if (period?.toLowerCase() === "pm" && hours !== 12) {
      hour24 += 12
    } else if (period?.toLowerCase() === "am" && hours === 12) {
      hour24 = 0
    }

    tomorrow.setHours(hour24, minutes || 0, 0, 0)

    return tomorrow
  }

  // Cleanup method to remove expired timers
  cleanup() {
    const now = new Date()

    for (const [id, scheduledMsg] of this.scheduledMessages.entries()) {
      if (!scheduledMsg.isActive || (scheduledMsg.scheduledTime < now && !scheduledMsg.recurring)) {
        const timer = this.timers.get(id)
        if (timer) {
          clearTimeout(timer)
          this.timers.delete(id)
        }
        this.scheduledMessages.delete(id)
      }
    }
  }
}
