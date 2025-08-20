export interface Song {
  id: string
  title: string
  artist: string
  duration: number
  url: string
  thumbnail?: string
  platform: "youtube" | "spotify" | "soundcloud"
}

export interface Playlist {
  id: string
  name: string
  songs: Song[]
  chatId: number
  createdBy: number
}

export class MusicService {
  private playlists: Map<string, Playlist> = new Map()
  private currentlyPlaying: Map<number, Song> = new Map()
  private queues: Map<number, Song[]> = new Map()

  async searchSong(query: string, platform: "youtube" | "spotify" | "all" = "all"): Promise<Song[]> {
    try {
      const results: Song[] = []

      // YouTube search (free API alternative)
      if (platform === "youtube" || platform === "all") {
        const youtubeResults = await this.searchYouTube(query)
        results.push(...youtubeResults)
      }

      // Spotify search (using free web scraping)
      if (platform === "spotify" || platform === "all") {
        const spotifyResults = await this.searchSpotify(query)
        results.push(...spotifyResults)
      }

      return results.slice(0, 10) // Limit to 10 results
    } catch (error) {
      console.error("Music search error:", error)
      return []
    }
  }

  private async searchYouTube(query: string): Promise<Song[]> {
    try {
      // Using YouTube's public search without API key
      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`

      // In a real implementation, you'd use a YouTube scraper or API
      // For now, return mock data with the personality
      return [
        {
          id: `yt_${Date.now()}`,
          title: `${query} - YouTube Result`,
          artist: "Various Artists",
          duration: 180,
          url: `https://youtube.com/watch?v=mock_${Date.now()}`,
          thumbnail: "/abstract-music-waves.png",
          platform: "youtube",
        },
      ]
    } catch (error) {
      console.error("YouTube search error:", error)
      return []
    }
  }

  private async searchSpotify(query: string): Promise<Song[]> {
    try {
      // Using Spotify's web player without API (limited functionality)
      // In a real implementation, you'd use Spotify Web API or scraping
      return [
        {
          id: `sp_${Date.now()}`,
          title: `${query} - Spotify Result`,
          artist: "Various Artists",
          duration: 200,
          url: `https://open.spotify.com/track/mock_${Date.now()}`,
          thumbnail: "/generic-album-cover.png",
          platform: "spotify",
        },
      ]
    } catch (error) {
      console.error("Spotify search error:", error)
      return []
    }
  }

  async playSong(chatId: number, song: Song): Promise<string> {
    try {
      this.currentlyPlaying.set(chatId, song)

      // In a real implementation, you'd integrate with audio streaming
      const responses = [
        `🎵 Yo, now spinning "${song.title}" by ${song.artist}. This track hits different, real talk.`,
        `🎶 Alright, playing "${song.title}" - hope y'all got good speakers for this one.`,
        `🎵 "${song.title}" coming at ya. If this doesn't vibe with you, your taste needs work, no cap.`,
        `🎶 Now playing: ${song.title}. Duration: ${Math.floor(song.duration / 60)}:${(song.duration % 60).toString().padStart(2, "0")}. Enjoy the ride.`,
      ]

      return responses[Math.floor(Math.random() * responses.length)]
    } catch (error) {
      console.error("Play song error:", error)
      return "Yo, something went wrong trying to play that track. Technology, am I right? 🤷‍♂️"
    }
  }

  async addToQueue(chatId: number, song: Song): Promise<string> {
    if (!this.queues.has(chatId)) {
      this.queues.set(chatId, [])
    }

    const queue = this.queues.get(chatId)!
    queue.push(song)

    const responses = [
      `✅ Added "${song.title}" to the queue. Position ${queue.length}. Patience is a virtue, my friend.`,
      `🎵 "${song.title}" is now queued up. ${queue.length} songs ahead of it - good things come to those who wait.`,
      `✅ Queue updated! "${song.title}" will play after ${queue.length - 1} other bangers.`,
    ]

    return responses[Math.floor(Math.random() * responses.length)]
  }

  async skipSong(chatId: number): Promise<string> {
    const queue = this.queues.get(chatId)

    if (queue && queue.length > 0) {
      const nextSong = queue.shift()!
      this.currentlyPlaying.set(chatId, nextSong)

      return `⏭️ Skipped! Now playing "${nextSong.title}" by ${nextSong.artist}. Hope this one's more your speed.`
    } else {
      this.currentlyPlaying.delete(chatId)
      return "⏹️ Nothing in the queue, so we're going silent. Add some tracks with /play or /search!"
    }
  }

  async getCurrentSong(chatId: number): Promise<string> {
    const current = this.currentlyPlaying.get(chatId)

    if (current) {
      return (
        `🎵 Currently playing: "${current.title}" by ${current.artist}\n` +
        `Platform: ${current.platform}\n` +
        `Duration: ${Math.floor(current.duration / 60)}:${(current.duration % 60).toString().padStart(2, "0")}`
      )
    } else {
      return "🔇 Nothing playing right now. The silence is deafening... /play something!"
    }
  }

  async getQueue(chatId: number): Promise<string> {
    const queue = this.queues.get(chatId)

    if (!queue || queue.length === 0) {
      return "📭 Queue is empty. Like my motivation on Monday mornings."
    }

    let message = "🎵 **Current Queue:**\n\n"
    queue.slice(0, 10).forEach((song, index) => {
      message += `${index + 1}. ${song.title} - ${song.artist}\n`
    })

    if (queue.length > 10) {
      message += `\n...and ${queue.length - 10} more tracks`
    }

    return message
  }

  async clearQueue(chatId: number): Promise<string> {
    this.queues.set(chatId, [])

    const responses = [
      "🗑️ Queue cleared! Starting fresh, like my browser history after... research.",
      "✅ Queue wiped clean. Sometimes you gotta start over, you know?",
      "🔄 Queue reset! Clean slate, new vibes.",
    ]

    return responses[Math.floor(Math.random() * responses.length)]
  }

  async createPlaylist(chatId: number, userId: number, name: string): Promise<string> {
    const playlistId = `pl_${chatId}_${Date.now()}`
    const playlist: Playlist = {
      id: playlistId,
      name,
      songs: [],
      chatId,
      createdBy: userId,
    }

    this.playlists.set(playlistId, playlist)

    return `📝 Created playlist "${name}"! Add songs with /playlist add ${playlistId} <song_search>`
  }

  async addToPlaylist(playlistId: string, song: Song): Promise<string> {
    const playlist = this.playlists.get(playlistId)

    if (!playlist) {
      return "❌ Playlist not found. Did you type the ID right? I'm not a mind reader here."
    }

    playlist.songs.push(song)

    return `✅ Added "${song.title}" to playlist "${playlist.name}". ${playlist.songs.length} tracks and counting!`
  }

  async getPlaylistInfo(playlistId: string): Promise<string> {
    const playlist = this.playlists.get(playlistId)

    if (!playlist) {
      return "❌ Playlist not found. Check that ID again, chief."
    }

    let message = `🎵 **${playlist.name}**\n`
    message += `📊 ${playlist.songs.length} tracks\n\n`

    playlist.songs.slice(0, 10).forEach((song, index) => {
      message += `${index + 1}. ${song.title} - ${song.artist}\n`
    })

    if (playlist.songs.length > 10) {
      message += `\n...and ${playlist.songs.length - 10} more tracks`
    }

    return message
  }
}
