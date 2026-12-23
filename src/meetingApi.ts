import {
  createSharedMeetings as _createSharedMeetings,
  getMeeting as _getMeeting,
  getSegment as _getSegment,
  listMeetings as _listMeetings,
  localMeetings as _localMeetings,
  sharedMeetings as _sharedMeetings,
} from './client/meetingCrud'
import {
  protocolLimit as _protocolLimit,
  type LatestRunInfo,
  type MeetingAccess,
  type MeetingMetadataPatch,
  type MeetingSummary,
  type RunProgressEvent,
} from './client/meetingValidation'
import { protocolHref as _protocolHref } from './client/protocolRun'

export type {
  LatestRunInfo,
  MeetingAccess,
  MeetingMetadataPatch,
  MeetingSummary,
  RunProgressEvent,
}

export const createSharedMeetings = _createSharedMeetings
export const sharedMeetings = _sharedMeetings
export const localMeetings = _localMeetings
export const protocolLimit = _protocolLimit
export const protocolHref = _protocolHref
export const getMeeting = _getMeeting
export const getSegment = _getSegment
export const listMeetings = _listMeetings
