export interface ProcessedDocument {
  id: string
  title: string
  content: string
  chunks: string[]
  metadata: {
    type: string
    source: string
    processedAt: Date
    wordCount: number
  }
}

export class KnowledgeService {
  private documents: Map<string, ProcessedDocument> = new Map()

  async processTextContent(content: string, title: string, source: string): Promise<string> {
    const doc: ProcessedDocument = {
      id: this.generateId(),
      title,
      content,
      chunks: this.chunkText(content),
      metadata: {
        type: "text",
        source,
        processedAt: new Date(),
        wordCount: content.split(" ").length,
      },
    }

    this.documents.set(doc.id, doc)
    return doc.id
  }

  async processUrlContent(url: string): Promise<string> {
    try {
      // In a real implementation, you would fetch and parse the URL content
      // For now, we'll simulate this
      const mockContent = `Content from ${url}: This is simulated content that would be extracted from the webpage.`

      return await this.processTextContent(mockContent, `Content from ${url}`, url)
    } catch (error) {
      console.error("Error processing URL:", error)
      throw new Error("Failed to process URL content")
    }
  }

  async processFileContent(fileContent: string, fileName: string, fileType: string): Promise<string> {
    try {
      let processedContent = fileContent

      // Process different file types
      switch (fileType.toLowerCase()) {
        case "pdf":
          processedContent = this.processPdfContent(fileContent)
          break
        case "docx":
          processedContent = this.processDocxContent(fileContent)
          break
        case "txt":
          processedContent = fileContent
          break
        default:
          throw new Error(`Unsupported file type: ${fileType}`)
      }

      return await this.processTextContent(processedContent, fileName, `file:${fileName}`)
    } catch (error) {
      console.error("Error processing file:", error)
      throw new Error("Failed to process file content")
    }
  }

  searchKnowledge(query: string, limit = 5): ProcessedDocument[] {
    const results: { doc: ProcessedDocument; score: number }[] = []
    const queryLower = query.toLowerCase()

    for (const doc of this.documents.values()) {
      let score = 0

      // Title match (higher weight)
      if (doc.title.toLowerCase().includes(queryLower)) {
        score += 10
      }

      // Content match
      const contentLower = doc.content.toLowerCase()
      const matches = (contentLower.match(new RegExp(queryLower, "g")) || []).length
      score += matches

      // Chunk matches
      for (const chunk of doc.chunks) {
        if (chunk.toLowerCase().includes(queryLower)) {
          score += 2
        }
      }

      if (score > 0) {
        results.push({ doc, score })
      }
    }

    return results
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((result) => result.doc)
  }

  getDocument(id: string): ProcessedDocument | undefined {
    return this.documents.get(id)
  }

  getAllDocuments(): ProcessedDocument[] {
    return Array.from(this.documents.values())
  }

  deleteDocument(id: string): boolean {
    return this.documents.delete(id)
  }

  getRelevantContext(query: string, maxChunks = 3): string {
    const relevantDocs = this.searchKnowledge(query, 5)
    const contextChunks: string[] = []

    for (const doc of relevantDocs) {
      const relevantChunks = doc.chunks.filter((chunk) => chunk.toLowerCase().includes(query.toLowerCase()))

      contextChunks.push(...relevantChunks.slice(0, 2))

      if (contextChunks.length >= maxChunks) {
        break
      }
    }

    return contextChunks.slice(0, maxChunks).join("\n\n")
  }

  private chunkText(text: string, chunkSize = 500): string[] {
    const words = text.split(" ")
    const chunks: string[] = []

    for (let i = 0; i < words.length; i += chunkSize) {
      const chunk = words.slice(i, i + chunkSize).join(" ")
      chunks.push(chunk)
    }

    return chunks
  }

  private processPdfContent(content: string): string {
    // In a real implementation, you would use a PDF parsing library
    // For now, return the content as-is
    return content
  }

  private processDocxContent(content: string): string {
    // In a real implementation, you would use a DOCX parsing library
    // For now, return the content as-is
    return content
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36)
  }
}
