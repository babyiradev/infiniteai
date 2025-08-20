export interface MediaGenerationOptions {
  style?: "realistic" | "artistic" | "anime" | "cartoon" | "cyberpunk" | "vintage"
  quality?: "draft" | "standard" | "high" | "ultra"
  aspectRatio?: "square" | "portrait" | "landscape" | "wide"
  nsfw?: boolean
}

export interface VideoGenerationOptions {
  duration?: number
  fps?: number
  style?: "cinematic" | "animation" | "timelapse" | "slowmo"
  quality?: "draft" | "standard" | "high"
}

export class MediaService {
  private falApiKey: string
  private botToken: string
  private generationHistory: Map<number, any[]> = new Map()

  constructor() {
    this.falApiKey = process.env.FAL_KEY || ""
    this.botToken = process.env.TELEGRAM_BOT_TOKEN || ""
  }

  async generateImage(chatId: number, prompt: string, options: MediaGenerationOptions = {}) {
    if (!prompt) {
      await this.sendMessage(
        chatId,
        "What should I draw? Give me something interesting to work with.\n\n/pic <your idea>",
      )
      return
    }

    // Add personality to the response
    const responses = [
      "Alright, let me cook up that image for you...",
      "Time to turn your imagination into pixels...",
      "Let's see what the AI gods have in store for this one...",
      "Creating some visual magic, hold tight...",
      "Firing up the image generators...",
    ]

    const randomResponse = responses[Math.floor(Math.random() * responses.length)]
    await this.sendMessage(chatId, randomResponse)

    try {
      // Enhance prompt based on style and bot personality
      const enhancedPrompt = this.enhanceImagePrompt(prompt, options)

      const response = await fetch("https://fal.run/fal-ai/flux/schnell", {
        method: "POST",
        headers: {
          Authorization: `Key ${this.falApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: enhancedPrompt,
          image_size: this.getImageSize(options.aspectRatio),
          num_inference_steps: this.getInferenceSteps(options.quality),
          enable_safety_checker: !options.nsfw,
          guidance_scale: 7.5,
        }),
      })

      const result = await response.json()

      if (result.images && result.images[0]) {
        // Store in history
        this.addToHistory(chatId, "image", { prompt, enhancedPrompt, url: result.images[0].url })

        // Send with personality-driven caption
        const caption = this.getImageCaption(prompt, options)
        await this.sendPhoto(chatId, result.images[0].url, caption)
      } else {
        const errorResponses = [
          "The AI decided to be difficult today. Try a different prompt?",
          "Image generation failed. Maybe the prompt was too wild for the algorithms.",
          "Couldn't generate that one. The AI is being picky.",
          "Generation failed. Try something less abstract or more specific.",
        ]
        await this.sendMessage(chatId, errorResponses[Math.floor(Math.random() * errorResponses.length)])
      }
    } catch (error) {
      console.error("[v0] Image generation error:", error)
      await this.sendMessage(
        chatId,
        "Image generation crashed. The servers are probably having a moment. Try again in a bit.",
      )
    }
  }

  async generateVideo(chatId: number, prompt: string, options: VideoGenerationOptions = {}) {
    if (!prompt) {
      await this.sendMessage(
        chatId,
        "What video should I make? Be specific - video generation is complex AF.\n\n/vid <your idea>",
      )
      return
    }

    const responses = [
      "Video generation is no joke... this might take a few minutes. Go grab a coffee.",
      "Creating a video from thin air... the AI is working overtime on this one.",
      "Video magic in progress... this is where things get really interesting.",
      "Turning your words into moving pictures... patience, grasshopper.",
    ]

    await this.sendMessage(chatId, responses[Math.floor(Math.random() * responses.length)])

    try {
      // First generate a base image for the video
      const imageResponse = await fetch("https://fal.run/fal-ai/flux/schnell", {
        method: "POST",
        headers: {
          Authorization: `Key ${this.falApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: `${prompt}, cinematic, high quality, detailed`,
          image_size: "landscape_16_9",
          num_inference_steps: 4,
        }),
      })

      const imageResult = await imageResponse.json()

      if (!imageResult.images || !imageResult.images[0]) {
        await this.sendMessage(chatId, "Couldn't generate the base image for the video. Try a simpler prompt.")
        return
      }

      // Now generate video from the image
      const videoResponse = await fetch("https://fal.run/fal-ai/runway-gen3/turbo/image-to-video", {
        method: "POST",
        headers: {
          Authorization: `Key ${this.falApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          image_url: imageResult.images[0].url,
          prompt: prompt,
          duration: options.duration || 5,
          aspect_ratio: "16:9",
          motion_bucket_id: 127,
        }),
      })

      const videoResult = await videoResponse.json()

      if (videoResult.video && videoResult.video.url) {
        // Store in history
        this.addToHistory(chatId, "video", { prompt, url: videoResult.video.url })

        const caption = `Your video: "${prompt}"\n\nReal talk: Video AI is still early, but this turned out pretty decent.`
        await this.sendVideo(chatId, videoResult.video.url, caption)
      } else {
        await this.sendMessage(chatId, "Video is still processing... check back in a minute or try a different prompt.")
      }
    } catch (error) {
      console.error("[v0] Video generation error:", error)
      await this.sendMessage(
        chatId,
        "Video generation is being weird right now. The AI video models are temperamental. Try again later?",
      )
    }
  }

  private enhanceImagePrompt(prompt: string, options: MediaGenerationOptions): string {
    let enhanced = prompt

    // Add style modifiers
    switch (options.style) {
      case "realistic":
        enhanced += ", photorealistic, high detail, professional photography"
        break
      case "artistic":
        enhanced += ", artistic, painterly, creative composition, masterpiece"
        break
      case "anime":
        enhanced += ", anime style, manga, japanese animation, vibrant colors"
        break
      case "cartoon":
        enhanced += ", cartoon style, animated, colorful, fun"
        break
      case "cyberpunk":
        enhanced += ", cyberpunk, neon lights, futuristic, dark atmosphere, sci-fi"
        break
      case "vintage":
        enhanced += ", vintage, retro, classic, aged, nostalgic"
        break
      default:
        enhanced += ", high quality, detailed, artistic"
    }

    // Add quality modifiers
    switch (options.quality) {
      case "ultra":
        enhanced += ", 8k, ultra high resolution, extremely detailed"
        break
      case "high":
        enhanced += ", 4k, high resolution, detailed"
        break
      case "standard":
        enhanced += ", good quality, clear"
        break
    }

    return enhanced
  }

  private getImageSize(aspectRatio?: string): string {
    switch (aspectRatio) {
      case "square":
        return "square_hd"
      case "portrait":
        return "portrait_4_3"
      case "landscape":
        return "landscape_4_3"
      case "wide":
        return "landscape_16_9"
      default:
        return "landscape_4_3"
    }
  }

  private getInferenceSteps(quality?: string): number {
    switch (quality) {
      case "ultra":
        return 8
      case "high":
        return 6
      case "standard":
        return 4
      case "draft":
        return 2
      default:
        return 4
    }
  }

  private getImageCaption(prompt: string, options: MediaGenerationOptions): string {
    const style = options.style || "standard"
    const captions = [
      `Here's your ${style} take on "${prompt}". Not bad for a bunch of math and electricity.`,
      `Generated: "${prompt}" in ${style} style. The AI did its thing.`,
      `Your image is ready: "${prompt}". Sometimes these algorithms surprise me.`,
      `Created in ${style} style: "${prompt}". Hope it matches what you had in mind.`,
    ]

    return captions[Math.floor(Math.random() * captions.length)]
  }

  private addToHistory(chatId: number, type: string, data: any) {
    if (!this.generationHistory.has(chatId)) {
      this.generationHistory.set(chatId, [])
    }

    const history = this.generationHistory.get(chatId)!
    history.push({
      type,
      timestamp: Date.now(),
      ...data,
    })

    // Keep only last 50 generations per chat
    if (history.length > 50) {
      history.shift()
    }
  }

  async getGenerationStats(chatId: number): Promise<string> {
    const history = this.generationHistory.get(chatId) || []

    if (history.length === 0) {
      return "You haven't generated any media yet. Try /pic or /vid to get started!"
    }

    const images = history.filter((h) => h.type === "image").length
    const videos = history.filter((h) => h.type === "video").length
    const recent = history.filter((h) => Date.now() - h.timestamp < 24 * 60 * 60 * 1000).length

    return (
      `📊 *Your Generation Stats*\n\n` +
      `🖼️ Images created: ${images}\n` +
      `🎬 Videos created: ${videos}\n` +
      `📅 Generated today: ${recent}\n\n` +
      `Keep creating! The AI gets better with practice.`
    )
  }

  private async sendMessage(chatId: number, text: string) {
    const url = `https://api.telegram.org/bot${this.botToken}/sendMessage`

    try {
      await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: text,
          parse_mode: "Markdown",
        }),
      })
    } catch (error) {
      console.error("[v0] Send message error:", error)
    }
  }

  private async sendPhoto(chatId: number, photoUrl: string, caption: string) {
    const url = `https://api.telegram.org/bot${this.botToken}/sendPhoto`

    try {
      await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          photo: photoUrl,
          caption: caption,
          parse_mode: "Markdown",
        }),
      })
    } catch (error) {
      console.error("[v0] Send photo error:", error)
    }
  }

  private async sendVideo(chatId: number, videoUrl: string, caption: string) {
    const url = `https://api.telegram.org/bot${this.botToken}/sendVideo`

    try {
      await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          video: videoUrl,
          caption: caption,
          parse_mode: "Markdown",
        }),
      })
    } catch (error) {
      console.error("[v0] Send video error:", error)
    }
  }

  async generateImageWithStyle(chatId: number, prompt: string, style: string, quality = "standard") {
    const options: MediaGenerationOptions = {
      style: style as any,
      quality: quality as any,
      aspectRatio: "landscape",
    }

    await this.generateImage(chatId, prompt, options)
  }

  async generateVideoWithOptions(chatId: number, prompt: string, duration = 5, style = "cinematic") {
    const options: VideoGenerationOptions = {
      duration,
      style: style as any,
      quality: "standard",
    }

    await this.generateVideo(chatId, prompt, options)
  }
}
