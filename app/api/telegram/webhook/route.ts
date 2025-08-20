import { type NextRequest, NextResponse } from "next/server"
import { TelegramBot } from "@/lib/telegram/bot"

export async function POST(request: NextRequest) {
  try {
    const bot = new TelegramBot()

    const update = await request.json()

    console.log(`[${new Date().toISOString()}] Received Telegram update:`, JSON.stringify(update, null, 2))

    // Process the Telegram update
    await bot.handleUpdate(update)

    return NextResponse.json({ ok: true, timestamp: new Date().toISOString() })
  } catch (error) {
    console.error("Webhook error:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        timestamp: new Date().toISOString(),
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function GET() {
  return NextResponse.json({
    status: "Telegram AI Bot webhook endpoint is active and ready for 24/7 operation",
    timestamp: new Date().toISOString(),
    features: [
      "AI Chat with GPT-4o & Claude 3.5",
      "Multi-chain blockchain tracking",
      "Twitter integration & raid tools",
      "Media generation (images & videos)",
      "Music player with YouTube/Spotify",
      "Advanced group moderation",
      "Meme generation & search",
      "Scheduled messaging",
      "Burn & reward tracking",
    ],
    personality: "Overthinking stoned genius - honest, no-bullshit AI assistant",
  })
}
