"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Checkbox } from "@/components/ui/checkbox"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Crown, Star, Shield, Users, Settings, Plus, Trash2, Eye, Clock } from "lucide-react"

interface AdminUser {
  id: number
  username: string
  firstName: string
  lastName?: string
  level: "super_admin" | "admin" | "moderator"
  permissions: string[]
  promotedAt: string
  promotedBy: string
  isActive: boolean
}

interface AdminAction {
  id: string
  adminName: string
  action: string
  targetUser?: string
  details: string
  timestamp: string
}

export function AdminPanel() {
  const [admins, setAdmins] = useState<AdminUser[]>([
    {
      id: 123456,
      username: "john_admin",
      firstName: "John",
      lastName: "Doe",
      level: "super_admin",
      permissions: ["all"],
      promotedAt: "2024-01-10",
      promotedBy: "System",
      isActive: true,
    },
    {
      id: 789012,
      username: "jane_mod",
      firstName: "Jane",
      lastName: "Smith",
      level: "moderator",
      permissions: ["warn_users", "mute_users", "delete_messages"],
      promotedAt: "2024-01-12",
      promotedBy: "john_admin",
      isActive: true,
    },
  ])

  const [adminActions, setAdminActions] = useState<AdminAction[]>([
    {
      id: "1",
      adminName: "john_admin",
      action: "promote_user",
      targetUser: "jane_mod",
      details: "Promoted to moderator",
      timestamp: "2024-01-15 14:30:00",
    },
    {
      id: "2",
      adminName: "jane_mod",
      action: "warn_user",
      targetUser: "spammer_user",
      details: "Warned for spam",
      timestamp: "2024-01-15 14:25:00",
    },
  ])

  const [newAdmin, setNewAdmin] = useState({
    userId: "",
    level: "moderator" as "super_admin" | "admin" | "moderator",
    customPermissions: [] as string[],
  })

  const adminLevels = [
    { value: "super_admin", label: "Super Admin", icon: Crown, color: "text-yellow-600" },
    { value: "admin", label: "Admin", icon: Star, color: "text-blue-600" },
    { value: "moderator", label: "Moderator", icon: Shield, color: "text-green-600" },
  ]

  const allPermissions = [
    { id: "promote_users", label: "Promote Users", category: "User Management" },
    { id: "demote_users", label: "Demote Users", category: "User Management" },
    { id: "ban_users", label: "Ban Users", category: "User Management" },
    { id: "kick_users", label: "Kick Users", category: "User Management" },
    { id: "mute_users", label: "Mute Users", category: "User Management" },
    { id: "warn_users", label: "Warn Users", category: "User Management" },
    { id: "delete_messages", label: "Delete Messages", category: "Message Management" },
    { id: "pin_messages", label: "Pin Messages", category: "Message Management" },
    { id: "edit_group_info", label: "Edit Group Info", category: "Message Management" },
    { id: "configure_bot", label: "Configure Bot", category: "Bot Management" },
    { id: "manage_rules", label: "Manage Rules", category: "Bot Management" },
    { id: "view_logs", label: "View Logs", category: "Bot Management" },
    { id: "manage_admins", label: "Manage Admins", category: "Bot Management" },
    { id: "configure_ai", label: "Configure AI", category: "AI Features" },
    { id: "manage_knowledge", label: "Manage Knowledge", category: "AI Features" },
  ]

  const handlePromoteUser = () => {
    if (newAdmin.userId && newAdmin.level) {
      const admin: AdminUser = {
        id: Number.parseInt(newAdmin.userId),
        username: `user_${newAdmin.userId}`,
        firstName: "New",
        lastName: "Admin",
        level: newAdmin.level,
        permissions: newAdmin.customPermissions,
        promotedAt: new Date().toISOString().split("T")[0],
        promotedBy: "current_admin",
        isActive: true,
      }
      setAdmins([...admins, admin])
      setNewAdmin({ userId: "", level: "moderator", customPermissions: [] })
    }
  }

  const handleDemoteAdmin = (adminId: number) => {
    setAdmins(admins.filter((admin) => admin.id !== adminId))
  }

  const getLevelIcon = (level: string) => {
    const levelConfig = adminLevels.find((l) => l.value === level)
    if (!levelConfig) return Shield
    return levelConfig.icon
  }

  const getLevelColor = (level: string) => {
    const levelConfig = adminLevels.find((l) => l.value === level)
    return levelConfig?.color || "text-gray-600"
  }

  const getLevelBadgeVariant = (level: string) => {
    switch (level) {
      case "super_admin":
        return "default"
      case "admin":
        return "secondary"
      case "moderator":
        return "outline"
      default:
        return "outline"
    }
  }

  const getActionBadgeVariant = (action: string) => {
    switch (action) {
      case "promote_user":
        return "default"
      case "demote_user":
        return "secondary"
      case "ban_user":
      case "kick_user":
        return "destructive"
      case "warn_user":
      case "mute_user":
        return "outline"
      default:
        return "outline"
    }
  }

  const groupedPermissions = allPermissions.reduce(
    (acc, permission) => {
      if (!acc[permission.category]) {
        acc[permission.category] = []
      }
      acc[permission.category].push(permission)
      return acc
    },
    {} as Record<string, typeof allPermissions>,
  )

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Admin Management
          </CardTitle>
          <CardDescription>Manage administrators and their permissions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-yellow-600">1</div>
              <div className="text-sm text-muted-foreground">Super Admins</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-blue-600">0</div>
              <div className="text-sm text-muted-foreground">Admins</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-green-600">1</div>
              <div className="text-sm text-muted-foreground">Moderators</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="admins" className="space-y-4">
        <TabsList>
          <TabsTrigger value="admins">Current Admins</TabsTrigger>
          <TabsTrigger value="promote">Promote User</TabsTrigger>
          <TabsTrigger value="actions">Admin Actions</TabsTrigger>
          <TabsTrigger value="permissions">Permissions</TabsTrigger>
        </TabsList>

        <TabsContent value="admins" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Current Administrators</CardTitle>
              <CardDescription>View and manage current group administrators</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {admins.map((admin) => {
                  const LevelIcon = getLevelIcon(admin.level)
                  return (
                    <div key={admin.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-4">
                        <Avatar>
                          <AvatarFallback>
                            {admin.firstName[0]}
                            {admin.lastName?.[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium">
                            {admin.firstName} {admin.lastName}
                          </div>
                          <div className="text-sm text-muted-foreground">@{admin.username}</div>
                          <div className="text-xs text-muted-foreground">
                            Promoted on {admin.promotedAt} by {admin.promotedBy}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                          <LevelIcon className={`h-4 w-4 ${getLevelColor(admin.level)}`} />
                          <Badge variant={getLevelBadgeVariant(admin.level)}>{admin.level.replace("_", " ")}</Badge>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {admin.permissions.length === 1 && admin.permissions[0] === "all"
                            ? "All permissions"
                            : `${admin.permissions.length} permissions`}
                        </div>
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                        {admin.level !== "super_admin" && (
                          <Button variant="ghost" size="sm" onClick={() => handleDemoteAdmin(admin.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}

                {admins.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No administrators found. Promote some users to get started.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="promote" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Promote User to Admin</CardTitle>
              <CardDescription>Grant administrative privileges to a user</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="user-id">User ID</Label>
                  <Input
                    id="user-id"
                    placeholder="Enter user ID"
                    value={newAdmin.userId}
                    onChange={(e) => setNewAdmin({ ...newAdmin, userId: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="admin-level">Admin Level</Label>
                  <Select
                    value={newAdmin.level}
                    onValueChange={(value) => setNewAdmin({ ...newAdmin, level: value as any })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {adminLevels.map((level) => {
                        const Icon = level.icon
                        return (
                          <SelectItem key={level.value} value={level.value}>
                            <div className="flex items-center gap-2">
                              <Icon className={`h-4 w-4 ${level.color}`} />
                              {level.label}
                            </div>
                          </SelectItem>
                        )
                      })}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-4">
                <Label>Custom Permissions (optional)</Label>
                <div className="space-y-4">
                  {Object.entries(groupedPermissions).map(([category, permissions]) => (
                    <div key={category} className="space-y-2">
                      <h4 className="font-medium text-sm">{category}</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {permissions.map((permission) => (
                          <div key={permission.id} className="flex items-center space-x-2">
                            <Checkbox
                              id={permission.id}
                              checked={newAdmin.customPermissions.includes(permission.id)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setNewAdmin({
                                    ...newAdmin,
                                    customPermissions: [...newAdmin.customPermissions, permission.id],
                                  })
                                } else {
                                  setNewAdmin({
                                    ...newAdmin,
                                    customPermissions: newAdmin.customPermissions.filter((p) => p !== permission.id),
                                  })
                                }
                              }}
                            />
                            <Label htmlFor={permission.id} className="text-sm">
                              {permission.label}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <Button onClick={handlePromoteUser} className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                Promote User
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="actions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Recent Admin Actions
              </CardTitle>
              <CardDescription>Monitor administrative actions and changes</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {adminActions.map((action) => (
                  <div key={action.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div>
                        <div className="font-medium">@{action.adminName}</div>
                        <div className="text-sm text-muted-foreground">{action.details}</div>
                        <div className="text-xs text-muted-foreground">{action.timestamp}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={getActionBadgeVariant(action.action)}>{action.action.replace("_", " ")}</Badge>
                      {action.targetUser && <Badge variant="outline">@{action.targetUser}</Badge>}
                    </div>
                  </div>
                ))}

                {adminActions.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">No recent admin actions recorded.</div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="permissions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Permission Reference
              </CardTitle>
              <CardDescription>Overview of all available administrative permissions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {Object.entries(groupedPermissions).map(([category, permissions]) => (
                  <div key={category} className="space-y-3">
                    <h3 className="font-semibold text-lg">{category}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {permissions.map((permission) => (
                        <div key={permission.id} className="p-3 border rounded-lg">
                          <div className="font-medium">{permission.label}</div>
                          <div className="text-sm text-muted-foreground">ID: {permission.id}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
