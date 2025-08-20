"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Shield, AlertTriangle, Settings, Plus, Trash2, Eye } from "lucide-react"

interface ModerationRule {
  id: string
  name: string
  type: "spam" | "flood" | "link" | "media" | "word" | "caps"
  enabled: boolean
  action: "warn" | "mute" | "kick" | "ban" | "delete"
  threshold?: number
  duration?: number
  whitelist?: string[]
  blacklist?: string[]
}

interface UserViolation {
  userId: number
  username: string
  type: string
  timestamp: string
  action: string
  reason: string
}

export function ModerationPanel() {
  const [rules, setRules] = useState<ModerationRule[]>([
    {
      id: "1",
      name: "Anti-Spam",
      type: "spam",
      enabled: true,
      action: "warn",
      threshold: 3,
    },
    {
      id: "2",
      name: "Flood Protection",
      type: "flood",
      enabled: true,
      action: "mute",
      threshold: 5,
      duration: 300,
    },
    {
      id: "3",
      name: "Link Filter",
      type: "link",
      enabled: false,
      action: "delete",
      whitelist: ["telegram.org", "github.com"],
    },
  ])

  const [violations, setViolations] = useState<UserViolation[]>([
    {
      userId: 123456,
      username: "spammer_user",
      type: "spam",
      timestamp: "2024-01-15 14:30:00",
      action: "warn",
      reason: "Repeated message spam detected",
    },
    {
      userId: 789012,
      username: "flood_user",
      type: "flood",
      timestamp: "2024-01-15 14:25:00",
      action: "mute",
      reason: "Flood detected: 8 messages in 1 minute",
    },
  ])

  const [newRule, setNewRule] = useState<Partial<ModerationRule>>({
    name: "",
    type: "spam",
    enabled: true,
    action: "warn",
  })

  const ruleTypes = [
    { value: "spam", label: "Anti-Spam" },
    { value: "flood", label: "Flood Protection" },
    { value: "link", label: "Link Filter" },
    { value: "media", label: "Media Filter" },
    { value: "word", label: "Word Filter" },
    { value: "caps", label: "Caps Filter" },
  ]

  const actions = [
    { value: "delete", label: "Delete Message" },
    { value: "warn", label: "Warn User" },
    { value: "mute", label: "Mute User" },
    { value: "kick", label: "Kick User" },
    { value: "ban", label: "Ban User" },
  ]

  const handleToggleRule = (ruleId: string) => {
    setRules(rules.map((rule) => (rule.id === ruleId ? { ...rule, enabled: !rule.enabled } : rule)))
  }

  const handleDeleteRule = (ruleId: string) => {
    setRules(rules.filter((rule) => rule.id !== ruleId))
  }

  const handleAddRule = () => {
    if (newRule.name && newRule.type) {
      const rule: ModerationRule = {
        id: Date.now().toString(),
        name: newRule.name,
        type: newRule.type as any,
        enabled: newRule.enabled || true,
        action: (newRule.action as any) || "warn",
        threshold: newRule.threshold,
        duration: newRule.duration,
        whitelist: newRule.whitelist,
        blacklist: newRule.blacklist,
      }
      setRules([...rules, rule])
      setNewRule({ name: "", type: "spam", enabled: true, action: "warn" })
    }
  }

  const getActionBadgeVariant = (action: string) => {
    switch (action) {
      case "delete":
        return "secondary"
      case "warn":
        return "outline"
      case "mute":
        return "default"
      case "kick":
        return "destructive"
      case "ban":
        return "destructive"
      default:
        return "outline"
    }
  }

  const getViolationBadgeVariant = (type: string) => {
    switch (type) {
      case "spam":
        return "destructive"
      case "flood":
        return "default"
      case "link":
        return "secondary"
      default:
        return "outline"
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Moderation Overview
          </CardTitle>
          <CardDescription>Monitor and manage group moderation activities</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-green-600">1,234</div>
              <div className="text-sm text-muted-foreground">Messages Processed</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-yellow-600">89</div>
              <div className="text-sm text-muted-foreground">Violations Detected</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-red-600">12</div>
              <div className="text-sm text-muted-foreground">Users Moderated</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="rules" className="space-y-4">
        <TabsList>
          <TabsTrigger value="rules">Moderation Rules</TabsTrigger>
          <TabsTrigger value="violations">Recent Violations</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="rules" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Active Rules</span>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Rule
                </Button>
              </CardTitle>
              <CardDescription>Configure automatic moderation rules for your groups</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {rules.map((rule) => (
                <div key={rule.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <Switch checked={rule.enabled} onCheckedChange={() => handleToggleRule(rule.id)} />
                    <div>
                      <div className="font-medium">{rule.name}</div>
                      <div className="text-sm text-muted-foreground">
                        Type: {rule.type} • Action: {rule.action}
                        {rule.threshold && ` • Threshold: ${rule.threshold}`}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={getActionBadgeVariant(rule.action)}>{rule.action}</Badge>
                    <Button variant="ghost" size="sm" onClick={() => handleDeleteRule(rule.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}

              {rules.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No moderation rules configured. Add some rules to start automated moderation.
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Add New Rule</CardTitle>
              <CardDescription>Create a custom moderation rule</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="rule-name">Rule Name</Label>
                  <Input
                    id="rule-name"
                    placeholder="Enter rule name"
                    value={newRule.name || ""}
                    onChange={(e) => setNewRule({ ...newRule, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rule-type">Rule Type</Label>
                  <Select
                    value={newRule.type}
                    onValueChange={(value) => setNewRule({ ...newRule, type: value as any })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ruleTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rule-action">Action</Label>
                  <Select
                    value={newRule.action}
                    onValueChange={(value) => setNewRule({ ...newRule, action: value as any })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {actions.map((action) => (
                        <SelectItem key={action.value} value={action.value}>
                          {action.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rule-threshold">Threshold (optional)</Label>
                  <Input
                    id="rule-threshold"
                    type="number"
                    placeholder="e.g., 3"
                    value={newRule.threshold || ""}
                    onChange={(e) =>
                      setNewRule({ ...newRule, threshold: Number.parseInt(e.target.value) || undefined })
                    }
                  />
                </div>
              </div>

              {(newRule.type === "link" || newRule.type === "word") && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="whitelist">Whitelist (one per line)</Label>
                    <Textarea
                      id="whitelist"
                      placeholder="Enter allowed items..."
                      rows={3}
                      value={newRule.whitelist?.join("\n") || ""}
                      onChange={(e) =>
                        setNewRule({ ...newRule, whitelist: e.target.value.split("\n").filter(Boolean) })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="blacklist">Blacklist (one per line)</Label>
                    <Textarea
                      id="blacklist"
                      placeholder="Enter blocked items..."
                      rows={3}
                      value={newRule.blacklist?.join("\n") || ""}
                      onChange={(e) =>
                        setNewRule({ ...newRule, blacklist: e.target.value.split("\n").filter(Boolean) })
                      }
                    />
                  </div>
                </div>
              )}

              <Button onClick={handleAddRule} className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                Add Rule
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="violations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Recent Violations
              </CardTitle>
              <CardDescription>Monitor recent moderation actions and violations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {violations.map((violation, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div>
                        <div className="font-medium">@{violation.username}</div>
                        <div className="text-sm text-muted-foreground">{violation.reason}</div>
                        <div className="text-xs text-muted-foreground">{violation.timestamp}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={getViolationBadgeVariant(violation.type)}>{violation.type}</Badge>
                      <Badge variant={getActionBadgeVariant(violation.action)}>{violation.action}</Badge>
                      <Button variant="ghost" size="sm">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}

                {violations.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No recent violations. Your groups are well-moderated!
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Moderation Settings
              </CardTitle>
              <CardDescription>Configure global moderation behavior</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Auto-Delete Violations</div>
                    <div className="text-sm text-muted-foreground">
                      Automatically delete messages that violate rules
                    </div>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Send Warning Messages</div>
                    <div className="text-sm text-muted-foreground">Send public warnings when users are moderated</div>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Log Moderation Actions</div>
                    <div className="text-sm text-muted-foreground">Keep detailed logs of all moderation activities</div>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Anonymous Admin Actions</div>
                    <div className="text-sm text-muted-foreground">Hide admin identity in moderation messages</div>
                  </div>
                  <Switch />
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="max-warnings">Maximum Warnings</Label>
                  <Input id="max-warnings" type="number" defaultValue="3" min="1" max="10" />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="mute-duration">Default Mute Duration (minutes)</Label>
                  <Input id="mute-duration" type="number" defaultValue="60" min="1" />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="flood-threshold">Flood Protection Threshold (messages/minute)</Label>
                  <Input id="flood-threshold" type="number" defaultValue="5" min="1" max="20" />
                </div>
              </div>

              <Button className="w-full">Save Settings</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
