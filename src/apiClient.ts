import {
  changePassword as _changePassword,
  getIdentity as _getIdentity,
  signIn as _signIn,
  updateProfile as _updateProfile,
} from './client/authApi'
import {
  apiFetch as _apiFetch,
  apiJson as _apiJson,
  ensureSession as _ensureSession,
  newRequestId as _newRequestId,
  normalizeApiBase as _normalizeApiBase,
} from './client/http'
import {
  SESSION_TOKEN_KEY as _SESSION_TOKEN_KEY,
  clearSession as _clearSession,
  expireTeamSession as _expireTeamSession,
  getSessionEpoch as _getSessionEpoch,
  handleUnauthorizedResponse as _handleUnauthorizedResponse,
  readSessionToken as _readSessionToken,
  subscribeUnauthorized as _subscribeUnauthorized,
} from './client/sessionState'
import {
  getSyncScope as _getSyncScope,
  notifyEntity as _notifyEntity,
  setSyncScope as _setSyncScope,
  subscribeEntity as _subscribeEntity,
} from './client/syncChannel'
import {
  createTeam as _createTeam,
  getTeamBilling as _getTeamBilling,
  renameTeam as _renameTeam,
  switchTeam as _switchTeam,
  updateTeamPlan as _updateTeamPlan,
} from './client/teamApi'
import { roles as _roles } from './client/types'
import { createApiServices as _createApiServices, type ApiServices } from './client/workspaceServices'

export type {
  AgendaSuggestAgentMeta,
  AgendaSuggestCommand,
  AgendaSuggestRef,
  AgendaSuggestedItem,
  AgendaSuggestion,
  ApiFetchOptions,
  CreatedInvite,
  ExternalRef,
  FollowupDigestBullet,
  FollowupDigestCommand,
  FollowupDigestPayload,
  Identity,
  InviteStatus,
  MeetingSummary,
  PasswordResetLink,
  QuestionItem,
  Role,
  SegmentLinkCounts,
  SourceDecision,
  SourceListItem,
  SourcePayload,
  SourceSearchResult,
  SyncEntity,
  TaskActivityItem,
  TaskItem,
  TeamBilling,
  TeamInvite,
  TeamMembership,
  TeamPlan,
  User,
} from './client/types'
export type { ApiServices }

export const SESSION_TOKEN_KEY = _SESSION_TOKEN_KEY
export const roles = _roles

export const setSyncScope = _setSyncScope
export const getSyncScope = _getSyncScope
export const notifyEntity = _notifyEntity
export const subscribeEntity = _subscribeEntity

export const getSessionEpoch = _getSessionEpoch
export const subscribeUnauthorized = _subscribeUnauthorized
export const readSessionToken = _readSessionToken
export const expireTeamSession = _expireTeamSession
export const clearSession = _clearSession
export const handleUnauthorizedResponse = _handleUnauthorizedResponse

export const normalizeApiBase = _normalizeApiBase
export const ensureSession = _ensureSession
export const apiFetch = _apiFetch
export const apiJson = _apiJson
export const newRequestId = _newRequestId

export const getIdentity = _getIdentity
export const signIn = _signIn
export const updateProfile = _updateProfile
export const changePassword = _changePassword

export const switchTeam = _switchTeam
export const createTeam = _createTeam
export const renameTeam = _renameTeam
export const getTeamBilling = _getTeamBilling
export const updateTeamPlan = _updateTeamPlan

export const createApiServices = _createApiServices
