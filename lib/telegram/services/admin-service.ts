import type { TelegramMessage } from "../types"

export interface AdminUser {
  userId: number
  chatId: number
  username?: string
  firstName: string
  lastName?: string
  level: AdminLevel
  permissions: AdminPermission[]
  promotedBy: number
  promotedAt: Date
  isActive: boolean
}

export enum AdminLevel {
  SUPER_ADMIN = "super_admin",
  ADMIN = "admin",
  MODERATOR = "moderator",
}

export enum AdminPermission {
  // User Management
  PROMOTE_USERS = "promote_users",
  DEMOTE_USERS = "demote_users",
  BAN_USERS = "ban_users",
  KICK_USERS = "kick_users",
  MUTE_USERS = "mute_users",
  WARN_USERS = "warn_users",

  // Message Management
  DELETE_MESSAGES = "delete_messages",
  PIN_MESSAGES = "pin_messages",
  EDIT_GROUP_INFO = "edit_group_info",

  // Bot Management
  CONFIGURE_BOT = "configure_bot",
  MANAGE_RULES = "manage_rules",
  VIEW_LOGS = "view_logs",
  MANAGE_ADMINS = "manage_admins",

  // AI Features
  CONFIGURE_AI = "configure_ai",
  MANAGE_KNOWLEDGE = "manage_knowledge",
}

export interface AdminAction {
  id: string
  adminId: number
  chatId: number
  action: string
  targetUserId?: number
  details: string
  timestamp: Date
}

export class AdminService {
  private admins: Map<string, AdminUser> = new Map() // userId:chatId -> AdminUser
  private adminActions: AdminAction[] = []
  private permissionHierarchy: Map<AdminLevel, AdminPermission[]> = new Map()

  constructor() {
    this.initializePermissionHierarchy()
  }

  async isAdmin(chatId: number, userId?: number): Promise<boolean> {
    if (!userId) return false

    const adminKey = `${userId}:${chatId}`
    const admin = this.admins.get(adminKey)
    return admin?.isActive || false
  }

  async getAdminLevel(chatId: number, userId: number): Promise<AdminLevel | null> {
    const adminKey = `${userId}:${chatId}`
    const admin = this.admins.get(adminKey)
    return admin?.level || null
  }

  async hasPermission(chatId: number, userId: number, permission: AdminPermission): Promise<boolean> {
    const adminKey = `${userId}:${chatId}`
    const admin = this.admins.get(adminKey)

    if (!admin || !admin.isActive) return false

    // Check if user has specific permission
    if (admin.permissions.includes(permission)) return true

    // Check if user's level includes this permission
    const levelPermissions = this.permissionHierarchy.get(admin.level) || []
    return levelPermissions.includes(permission)
  }

  async promoteUser(
    chatId: number,
    targetUserId: number,
    promoterUserId: number,
    level: AdminLevel = AdminLevel.MODERATOR,
    customPermissions?: AdminPermission[],
  ): Promise<{ success: boolean; message: string }> {
    // Check if promoter has permission
    const canPromote = await this.hasPermission(chatId, promoterUserId, AdminPermission.PROMOTE_USERS)
    if (!canPromote) {
      return { success: false, message: "You don't have permission to promote users" }
    }

    // Check if target is already an admin
    const existingAdmin = await this.isAdmin(chatId, targetUserId)
    if (existingAdmin) {
      return { success: false, message: "User is already an admin" }
    }

    // Get user info (in real implementation, fetch from Telegram API)
    const userInfo = await this.getUserInfo(targetUserId)
    if (!userInfo) {
      return { success: false, message: "Could not fetch user information" }
    }

    // Create admin user
    const adminKey = `${targetUserId}:${chatId}`
    const permissions = customPermissions || this.permissionHierarchy.get(level) || []

    const newAdmin: AdminUser = {
      userId: targetUserId,
      chatId: chatId,
      username: userInfo.username,
      firstName: userInfo.firstName,
      lastName: userInfo.lastName,
      level: level,
      permissions: permissions,
      promotedBy: promoterUserId,
      promotedAt: new Date(),
      isActive: true,
    }

    this.admins.set(adminKey, newAdmin)

    // Log the action
    await this.logAction(promoterUserId, chatId, "promote_user", targetUserId, `Promoted to ${level}`)

    return { success: true, message: `User promoted to ${level}` }
  }

  async demoteUser(
    chatId: number,
    targetUserId: number,
    demoterUserId: number,
  ): Promise<{ success: boolean; message: string }> {
    // Check if demoter has permission
    const canDemote = await this.hasPermission(chatId, demoterUserId, AdminPermission.DEMOTE_USERS)
    if (!canDemote) {
      return { success: false, message: "You don't have permission to demote users" }
    }

    // Check if target is an admin
    const adminKey = `${targetUserId}:${chatId}`
    const targetAdmin = this.admins.get(adminKey)
    if (!targetAdmin) {
      return { success: false, message: "User is not an admin" }
    }

    // Check hierarchy - can't demote someone of equal or higher level
    const demoterLevel = await this.getAdminLevel(chatId, demoterUserId)
    if (demoterLevel && !this.canManageLevel(demoterLevel, targetAdmin.level)) {
      return { success: false, message: "You cannot demote this admin (insufficient privileges)" }
    }

    // Remove admin
    this.admins.delete(adminKey)

    // Log the action
    await this.logAction(demoterUserId, chatId, "demote_user", targetUserId, `Demoted from ${targetAdmin.level}`)

    return { success: true, message: "User demoted successfully" }
  }

  async handleAdminCommand(message: TelegramMessage): Promise<string> {
    const text = message.text || ""
    const parts = text.split(" ")
    const command = parts[0].toLowerCase()
    const chatId = message.chat.id
    const adminId = message.from?.id

    if (!adminId) return "Invalid command"

    switch (command) {
      case "/promote":
        return await this.handlePromoteCommand(parts, chatId, adminId, message)
      case "/demote":
        return await this.handleDemoteCommand(parts, chatId, adminId, message)
      case "/adminlist":
        return await this.handleAdminListCommand(chatId, adminId)
      case "/setpermissions":
        return await this.handleSetPermissionsCommand(parts, chatId, adminId)
      case "/admininfo":
        return await this.handleAdminInfoCommand(parts, chatId, adminId)
      default:
        return "Unknown admin command"
    }
  }

  async getAdminList(chatId: number): Promise<AdminUser[]> {
    const admins: AdminUser[] = []

    for (const [key, admin] of this.admins.entries()) {
      if (admin.chatId === chatId && admin.isActive) {
        admins.push(admin)
      }
    }

    return admins.sort((a, b) => {
      const levelOrder = { super_admin: 0, admin: 1, moderator: 2 }
      return levelOrder[a.level] - levelOrder[b.level]
    })
  }

  async getAdminActions(chatId: number, limit = 50): Promise<AdminAction[]> {
    return this.adminActions
      .filter((action) => action.chatId === chatId)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit)
  }

  async syncWithTelegramAdmins(chatId: number): Promise<void> {
    // In a real implementation, this would fetch admin list from Telegram API
    // and sync with our local admin database
    try {
      // const telegramAdmins = await this.getTelegramAdmins(chatId)
      // Sync logic here
    } catch (error) {
      console.error("Failed to sync with Telegram admins:", error)
    }
  }

  private async handlePromoteCommand(
    parts: string[],
    chatId: number,
    adminId: number,
    message: TelegramMessage,
  ): Promise<string> {
    if (parts.length < 2) {
      return "Usage: /promote <user> [level] - Reply to a message or mention a user"
    }

    const targetUserId = this.extractTargetUser(parts, message)
    if (!targetUserId) {
      return "Please reply to a message or provide a valid user ID"
    }

    const level = (parts[2] as AdminLevel) || AdminLevel.MODERATOR
    if (!Object.values(AdminLevel).includes(level)) {
      return `Invalid level. Available levels: ${Object.values(AdminLevel).join(", ")}`
    }

    const result = await this.promoteUser(chatId, targetUserId, adminId, level)
    return result.message
  }

  private async handleDemoteCommand(
    parts: string[],
    chatId: number,
    adminId: number,
    message: TelegramMessage,
  ): Promise<string> {
    const targetUserId = this.extractTargetUser(parts, message)
    if (!targetUserId) {
      return "Please reply to a message or provide a valid user ID"
    }

    const result = await this.demoteUser(chatId, targetUserId, adminId)
    return result.message
  }

  private async handleAdminListCommand(chatId: number, adminId: number): Promise<string> {
    const canViewAdmins = await this.hasPermission(chatId, adminId, AdminPermission.VIEW_LOGS)
    if (!canViewAdmins) {
      return "You don't have permission to view admin list"
    }

    const admins = await this.getAdminList(chatId)
    if (admins.length === 0) {
      return "No admins found in this group"
    }

    let response = "*Group Administrators:*\n\n"
    for (const admin of admins) {
      const levelEmoji = this.getLevelEmoji(admin.level)
      response += `${levelEmoji} ${admin.firstName}${admin.lastName ? " " + admin.lastName : ""}`
      if (admin.username) {
        response += ` (@${admin.username})`
      }
      response += ` - ${admin.level}\n`
    }

    return response
  }

  private async handleSetPermissionsCommand(parts: string[], chatId: number, adminId: number): Promise<string> {
    const canManageAdmins = await this.hasPermission(chatId, adminId, AdminPermission.MANAGE_ADMINS)
    if (!canManageAdmins) {
      return "You don't have permission to manage admin permissions"
    }

    if (parts.length < 3) {
      return "Usage: /setpermissions <user> <permission1,permission2,...>"
    }

    // Implementation for setting custom permissions
    return "Permission management feature coming soon"
  }

  private async handleAdminInfoCommand(parts: string[], chatId: number, adminId: number): Promise<string> {
    const targetUserId = parts.length > 1 ? Number.parseInt(parts[1]) : adminId
    if (isNaN(targetUserId)) {
      return "Invalid user ID"
    }

    const adminKey = `${targetUserId}:${chatId}`
    const admin = this.admins.get(adminKey)

    if (!admin) {
      return "User is not an admin"
    }

    let response = `*Admin Information:*\n\n`
    response += `👤 Name: ${admin.firstName}${admin.lastName ? " " + admin.lastName : ""}\n`
    if (admin.username) {
      response += `🔗 Username: @${admin.username}\n`
    }
    response += `⭐ Level: ${admin.level}\n`
    response += `📅 Promoted: ${admin.promotedAt.toLocaleDateString()}\n`
    response += `👥 Promoted by: ${admin.promotedBy}\n`
    response += `🔐 Permissions: ${admin.permissions.length}\n`

    return response
  }

  private extractTargetUser(parts: string[], message?: TelegramMessage): number | null {
    // Check if replying to a message
    if (message?.reply_to_message?.from?.id) {
      return message.reply_to_message.from.id
    }

    // Check if user ID is provided
    if (parts.length > 1) {
      const userId = Number.parseInt(parts[1])
      if (!isNaN(userId)) {
        return userId
      }
    }

    return null
  }

  private canManageLevel(managerLevel: AdminLevel, targetLevel: AdminLevel): boolean {
    const hierarchy = {
      [AdminLevel.SUPER_ADMIN]: 3,
      [AdminLevel.ADMIN]: 2,
      [AdminLevel.MODERATOR]: 1,
    }

    return hierarchy[managerLevel] > hierarchy[targetLevel]
  }

  private getLevelEmoji(level: AdminLevel): string {
    switch (level) {
      case AdminLevel.SUPER_ADMIN:
        return "👑"
      case AdminLevel.ADMIN:
        return "⭐"
      case AdminLevel.MODERATOR:
        return "🛡️"
      default:
        return "👤"
    }
  }

  private async getUserInfo(userId: number): Promise<{
    username?: string
    firstName: string
    lastName?: string
  } | null> {
    // In a real implementation, this would fetch user info from Telegram API
    // For now, return mock data
    return {
      username: `user${userId}`,
      firstName: "User",
      lastName: String(userId),
    }
  }

  private async logAction(
    adminId: number,
    chatId: number,
    action: string,
    targetUserId?: number,
    details?: string,
  ): Promise<void> {
    const actionLog: AdminAction = {
      id: this.generateId(),
      adminId,
      chatId,
      action,
      targetUserId,
      details: details || "",
      timestamp: new Date(),
    }

    this.adminActions.push(actionLog)

    // Keep only last 1000 actions
    if (this.adminActions.length > 1000) {
      this.adminActions.splice(0, this.adminActions.length - 1000)
    }
  }

  private initializePermissionHierarchy(): void {
    // Super Admin - All permissions
    this.permissionHierarchy.set(AdminLevel.SUPER_ADMIN, Object.values(AdminPermission))

    // Admin - Most permissions except super admin functions
    this.permissionHierarchy.set(AdminLevel.ADMIN, [
      AdminPermission.PROMOTE_USERS,
      AdminPermission.DEMOTE_USERS,
      AdminPermission.BAN_USERS,
      AdminPermission.KICK_USERS,
      AdminPermission.MUTE_USERS,
      AdminPermission.WARN_USERS,
      AdminPermission.DELETE_MESSAGES,
      AdminPermission.PIN_MESSAGES,
      AdminPermission.EDIT_GROUP_INFO,
      AdminPermission.MANAGE_RULES,
      AdminPermission.VIEW_LOGS,
      AdminPermission.CONFIGURE_AI,
      AdminPermission.MANAGE_KNOWLEDGE,
    ])

    // Moderator - Basic moderation permissions
    this.permissionHierarchy.set(AdminLevel.MODERATOR, [
      AdminPermission.KICK_USERS,
      AdminPermission.MUTE_USERS,
      AdminPermission.WARN_USERS,
      AdminPermission.DELETE_MESSAGES,
      AdminPermission.VIEW_LOGS,
    ])
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36)
  }
}
