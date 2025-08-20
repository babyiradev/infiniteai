export interface MemeData {
  id: string
  title: string
  url: string
  author: string
  subreddit: string
  score: number
  created: number
}

export interface GeneratedMeme {
  imageUrl: string
  topText: string
  bottomText: string
  template: string
}

export class MemeService {
  private memeCache: MemeData[] = []
  private lastFetch = 0
  private cacheTimeout = 10 * 60 * 1000 // 10 minutes

  constructor() {
    this.refreshMemeCache()
  }

  async getRandomMeme(): Promise<string> {
    await this.ensureFreshMemes()

    if (this.memeCache.length === 0) {
      return "Yo, the meme machine is broken right now. Try again in a bit, or maybe the internet ran out of memes? 🤔"
    }

    const randomMeme = this.memeCache[Math.floor(Math.random() * this.memeCache.length)]

    return (
      `🎭 *Random Meme Time!*\n\n` +
      `📝 **${randomMeme.title}**\n` +
      `👤 By: u/${randomMeme.author}\n` +
      `📊 Score: ${randomMeme.score.toLocaleString()}\n` +
      `🏠 From: r/${randomMeme.subreddit}\n\n` +
      `${randomMeme.url}`
    )
  }

  async generateMeme(prompt: string): Promise<string> {
    try {
      // Use fal.ai for meme generation
      const response = await fetch("https://fal.run/fal-ai/flux/schnell", {
        method: "POST",
        headers: {
          Authorization: `Key ${process.env.FAL_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: `Create a funny meme about: ${prompt}. Make it humorous and relatable. Meme style image with bold text.`,
          image_size: "square",
          num_inference_steps: 4,
          enable_safety_checker: true,
        }),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()

      if (result.images && result.images.length > 0) {
        return (
          `🎨 *Fresh Meme Generated!* 🎨\n\n` +
          `📝 Prompt: "${prompt}"\n\n` +
          `${result.images[0].url}\n\n` +
          `Hope this makes you laugh, you beautiful degenerate! 😂`
        )
      } else {
        throw new Error("No image generated")
      }
    } catch (error) {
      console.error("[v0] Error generating meme:", error)

      // Fallback to text-based meme
      return this.generateTextMeme(prompt)
    }
  }

  private generateTextMeme(prompt: string): string {
    const memeTemplates = [
      `*Drake pointing away*: Regular ${prompt}\n*Drake pointing*: ${prompt} but make it crypto`,
      `*Distracted boyfriend*:\nBoyfriend: Me\nGirlfriend: My current portfolio\nOther woman: ${prompt}`,
      `*This is fine dog*:\n"Everything is fine"\n*${prompt} happening in background*`,
      `*Expanding brain*:\n• Ignoring ${prompt}\n• Thinking about ${prompt}\n• Researching ${prompt}\n• Becoming ${prompt}`,
      `*Two buttons*:\n[Button 1: Ignore ${prompt}]\n[Button 2: Obsess over ${prompt}]\n*Sweating guy*: Me`,
    ]

    const randomTemplate = memeTemplates[Math.floor(Math.random() * memeTemplates.length)]

    return (
      `🎭 *Text Meme Generated!* 🎭\n\n${randomTemplate}\n\n` +
      `Sorry, the image generator is being moody. But hey, text memes hit different sometimes! 😄`
    )
  }

  private async ensureFreshMemes() {
    if (Date.now() - this.lastFetch > this.cacheTimeout) {
      await this.refreshMemeCache()
    }
  }

  private async refreshMemeCache() {
    try {
      // Fetch from multiple meme subreddits
      const subreddits = ["memes", "dankmemes", "wholesomememes", "cryptomemes", "programmerhumor"]
      const allMemes: MemeData[] = []

      for (const subreddit of subreddits) {
        try {
          const response = await fetch(`https://www.reddit.com/r/${subreddit}/hot.json?limit=25`, {
            headers: {
              "User-Agent": "TelegramBot/1.0",
            },
          })

          if (response.ok) {
            const data = await response.json()
            const posts = data.data.children
              .filter(
                (post: any) =>
                  post.data.post_hint === "image" &&
                  !post.data.over_18 &&
                  (post.data.url.includes(".jpg") || post.data.url.includes(".png") || post.data.url.includes(".gif")),
              )
              .map((post: any) => ({
                id: post.data.id,
                title: post.data.title,
                url: post.data.url,
                author: post.data.author,
                subreddit: post.data.subreddit,
                score: post.data.score,
                created: post.data.created_utc * 1000,
              }))

            allMemes.push(...posts)
          }
        } catch (error) {
          console.error(`[v0] Error fetching from r/${subreddit}:`, error)
        }
      }

      // Sort by score and keep top memes
      this.memeCache = allMemes.sort((a, b) => b.score - a.score).slice(0, 100)

      this.lastFetch = Date.now()
      console.log(`[v0] Refreshed meme cache with ${this.memeCache.length} memes`)
    } catch (error) {
      console.error("[v0] Error refreshing meme cache:", error)
    }
  }

  async searchMemes(query: string): Promise<string> {
    await this.ensureFreshMemes()

    const matchingMemes = this.memeCache.filter(
      (meme) =>
        meme.title.toLowerCase().includes(query.toLowerCase()) ||
        meme.subreddit.toLowerCase().includes(query.toLowerCase()),
    )

    if (matchingMemes.length === 0) {
      return `Couldn't find any memes about "${query}". Either it's too niche or not meme-worthy yet. Try something else! 🤷‍♂️`
    }

    const randomMatch = matchingMemes[Math.floor(Math.random() * matchingMemes.length)]

    return (
      `🔍 *Meme Search Result for "${query}"*\n\n` +
      `📝 **${randomMatch.title}**\n` +
      `👤 By: u/${randomMatch.author}\n` +
      `📊 Score: ${randomMatch.score.toLocaleString()}\n` +
      `🏠 From: r/${randomMatch.subreddit}\n\n` +
      `${randomMatch.url}`
    )
  }
}
