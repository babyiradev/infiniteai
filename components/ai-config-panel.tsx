"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Brain, Database, Link, FileText, Trash2, Plus } from "lucide-react"

interface KnowledgeSource {
  id: string
  type: "text" | "url" | "file"
  title: string
  content: string
  createdAt: string
}

export function AIConfigPanel() {
  const [selectedModel, setSelectedModel] = useState("gpt-4o")
  const [knowledgeSources, setKnowledgeSources] = useState<KnowledgeSource[]>([
    {
      id: "1",
      type: "text",
      title: "Bot Capabilities",
      content: "I am an advanced AI assistant with moderation capabilities...",
      createdAt: "2024-01-15",
    },
    {
      id: "2",
      type: "url",
      title: "Company Website",
      content: "https://example.com",
      createdAt: "2024-01-14",
    },
  ])

  const [newSource, setNewSource] = useState({
    type: "text" as "text" | "url" | "file",
    title: "",
    content: "",
  })

  const models = [
    { id: "gpt-4o", name: "GPT-4o", provider: "OpenAI" },
    { id: "gpt-3.5-turbo", name: "GPT-3.5 Turbo", provider: "OpenAI" },
    { id: "claude-3-5-sonnet", name: "Claude 3.5 Sonnet", provider: "Anthropic" },
  ]

  const handleAddKnowledgeSource = () => {
    if (newSource.title && newSource.content) {
      const source: KnowledgeSource = {
        id: Date.now().toString(),
        ...newSource,
        createdAt: new Date().toISOString().split("T")[0],
      }
      setKnowledgeSources([...knowledgeSources, source])
      setNewSource({ type: "text", title: "", content: "" })
    }
  }

  const handleDeleteSource = (id: string) => {
    setKnowledgeSources(knowledgeSources.filter((source) => source.id !== id))
  }

  const getSourceIcon = (type: string) => {
    switch (type) {
      case "text":
        return <FileText className="h-4 w-4" />
      case "url":
        return <Link className="h-4 w-4" />
      case "file":
        return <Database className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI Configuration
          </CardTitle>
          <CardDescription>Configure AI models and behavior settings</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="model-select">AI Model</Label>
            <Select value={selectedModel} onValueChange={setSelectedModel}>
              <SelectTrigger>
                <SelectValue placeholder="Select AI model" />
              </SelectTrigger>
              <SelectContent>
                {models.map((model) => (
                  <SelectItem key={model.id} value={model.id}>
                    <div className="flex items-center justify-between w-full">
                      <span>{model.name}</span>
                      <Badge variant="outline" className="ml-2">
                        {model.provider}
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="temperature">Temperature</Label>
              <Input id="temperature" type="number" min="0" max="2" step="0.1" defaultValue="0.7" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="max-tokens">Max Tokens</Label>
              <Input id="max-tokens" type="number" min="100" max="4000" defaultValue="1000" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Knowledge Base
          </CardTitle>
          <CardDescription>Manage custom knowledge sources for enhanced AI responses</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="sources" className="space-y-4">
            <TabsList>
              <TabsTrigger value="sources">Knowledge Sources</TabsTrigger>
              <TabsTrigger value="add">Add New Source</TabsTrigger>
            </TabsList>

            <TabsContent value="sources" className="space-y-4">
              {knowledgeSources.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No knowledge sources added yet. Add some to enhance AI responses.
                </div>
              ) : (
                <div className="space-y-3">
                  {knowledgeSources.map((source) => (
                    <div key={source.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        {getSourceIcon(source.type)}
                        <div>
                          <div className="font-medium">{source.title}</div>
                          <div className="text-sm text-muted-foreground">
                            {source.type === "text" ? `${source.content.length} characters` : source.content}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{source.type}</Badge>
                        <Button variant="ghost" size="sm" onClick={() => handleDeleteSource(source.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="add" className="space-y-4">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="source-type">Source Type</Label>
                  <Select
                    value={newSource.type}
                    onValueChange={(value: "text" | "url" | "file") => setNewSource({ ...newSource, type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">Text Content</SelectItem>
                      <SelectItem value="url">Website URL</SelectItem>
                      <SelectItem value="file">File Upload</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="source-title">Title</Label>
                  <Input
                    id="source-title"
                    placeholder="Enter a descriptive title"
                    value={newSource.title}
                    onChange={(e) => setNewSource({ ...newSource, title: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="source-content">{newSource.type === "url" ? "URL" : "Content"}</Label>
                  {newSource.type === "text" ? (
                    <Textarea
                      id="source-content"
                      placeholder="Enter your knowledge content here..."
                      rows={6}
                      value={newSource.content}
                      onChange={(e) => setNewSource({ ...newSource, content: e.target.value })}
                    />
                  ) : (
                    <Input
                      id="source-content"
                      placeholder={newSource.type === "url" ? "https://example.com" : "Upload file (coming soon)"}
                      value={newSource.content}
                      onChange={(e) => setNewSource({ ...newSource, content: e.target.value })}
                      disabled={newSource.type === "file"}
                    />
                  )}
                </div>

                <Button onClick={handleAddKnowledgeSource} className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Knowledge Source
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
