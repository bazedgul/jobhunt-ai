// Google Calendar Integration
// To use this feature, set up a Google Cloud project and enable Calendar API

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_API_KEY
const DISCOVERY_DOC = 'https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest'
const SCOPES = 'https://www.googleapis.com/auth/calendar.events'

let gapiInited = false
let gisInited = false
let tokenClient = null

// Check if Google Calendar is configured
export const isGoogleCalendarConfigured = () => {
  return Boolean(GOOGLE_CLIENT_ID && GOOGLE_API_KEY)
}

// Load the Google API script
export const loadGoogleAPI = () => {
  return new Promise((resolve, reject) => {
    if (window.gapi) {
      resolve(window.gapi)
      return
    }

    const script = document.createElement('script')
    script.src = 'https://apis.google.com/js/api.js'
    script.async = true
    script.defer = true
    script.onload = () => resolve(window.gapi)
    script.onerror = reject
    document.head.appendChild(script)
  })
}

// Load the Google Identity Services script
export const loadGoogleIdentityServices = () => {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts) {
      resolve(window.google)
      return
    }

    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => resolve(window.google)
    script.onerror = reject
    document.head.appendChild(script)
  })
}

// Initialize GAPI client
export const initGapiClient = async () => {
  if (!isGoogleCalendarConfigured()) {
    console.log('Google Calendar not configured')
    return false
  }

  try {
    await loadGoogleAPI()

    await new Promise((resolve, reject) => {
      window.gapi.load('client', { callback: resolve, onerror: reject })
    })

    await window.gapi.client.init({
      apiKey: GOOGLE_API_KEY,
      discoveryDocs: [DISCOVERY_DOC],
    })

    gapiInited = true
    return true
  } catch (error) {
    console.error('Error initializing GAPI:', error)
    return false
  }
}

// Initialize Google Identity Services
export const initGoogleIdentity = async () => {
  if (!isGoogleCalendarConfigured()) {
    return false
  }

  try {
    await loadGoogleIdentityServices()

    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: SCOPES,
      callback: '', // Will be set when needed
    })

    gisInited = true
    return true
  } catch (error) {
    console.error('Error initializing GIS:', error)
    return false
  }
}

// Initialize both APIs
export const initGoogleCalendar = async () => {
  const gapiResult = await initGapiClient()
  const gisResult = await initGoogleIdentity()
  return gapiResult && gisResult
}

// Check if user is signed in to Google
export const isGoogleSignedIn = () => {
  return gapiInited && window.gapi?.client?.getToken() !== null
}

// Sign in to Google
export const signInGoogle = () => {
  return new Promise((resolve, reject) => {
    if (!tokenClient) {
      reject(new Error('Token client not initialized'))
      return
    }

    tokenClient.callback = async (response) => {
      if (response.error) {
        reject(response)
        return
      }
      resolve(response)
    }

    if (window.gapi?.client?.getToken() === null) {
      // Prompt for consent
      tokenClient.requestAccessToken({ prompt: 'consent' })
    } else {
      // Skip consent for returning users
      tokenClient.requestAccessToken({ prompt: '' })
    }
  })
}

// Sign out from Google
export const signOutGoogle = () => {
  const token = window.gapi?.client?.getToken()
  if (token !== null) {
    window.google.accounts.oauth2.revoke(token.access_token)
    window.gapi.client.setToken('')
  }
}

// Create a calendar event
export const createCalendarEvent = async (event) => {
  if (!isGoogleSignedIn()) {
    throw new Error('Not signed in to Google')
  }

  const calendarEvent = {
    summary: event.title,
    description: event.description || '',
    start: {
      dateTime: event.startDateTime,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
    end: {
      dateTime: event.endDateTime,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'popup', minutes: 60 },
        { method: 'popup', minutes: 10 },
      ],
    },
  }

  if (event.location) {
    calendarEvent.location = event.location
  }

  const response = await window.gapi.client.calendar.events.insert({
    calendarId: 'primary',
    resource: calendarEvent,
  })

  return response.result
}

// Delete a calendar event
export const deleteCalendarEvent = async (eventId) => {
  if (!isGoogleSignedIn()) {
    throw new Error('Not signed in to Google')
  }

  await window.gapi.client.calendar.events.delete({
    calendarId: 'primary',
    eventId: eventId,
  })
}

// Get calendar events
export const getCalendarEvents = async (timeMin, timeMax) => {
  if (!isGoogleSignedIn()) {
    throw new Error('Not signed in to Google')
  }

  const response = await window.gapi.client.calendar.events.list({
    calendarId: 'primary',
    timeMin: timeMin.toISOString(),
    timeMax: timeMax.toISOString(),
    showDeleted: false,
    singleEvents: true,
    orderBy: 'startTime',
  })

  return response.result.items || []
}

// Sync job events to Google Calendar
export const syncJobsToGoogleCalendar = async (jobs, options = {}) => {
  if (!isGoogleSignedIn()) {
    throw new Error('Not signed in to Google')
  }

  const results = {
    synced: [],
    failed: [],
  }

  for (const job of jobs) {
    try {
      // Sync interview
      if (options.syncInterviews && job.interview_date) {
        const interviewDate = new Date(job.interview_date)
        const endDate = new Date(interviewDate)
        endDate.setHours(endDate.getHours() + 1)

        const event = await createCalendarEvent({
          title: `Interview: ${job.title} at ${job.company}`,
          description: `Job Interview\n\nPosition: ${job.title}\nCompany: ${job.company}\n${job.url ? `Job URL: ${job.url}` : ''}\n\nType: ${job.interview_type || 'Video Call'}`,
          startDateTime: interviewDate.toISOString(),
          endDateTime: endDate.toISOString(),
          location: job.interview_type === 'onsite' ? job.location : '',
        })

        results.synced.push({ type: 'interview', job, googleEventId: event.id })
      }

      // Sync deadline
      if (options.syncDeadlines && job.deadline) {
        const deadlineDate = new Date(job.deadline)
        deadlineDate.setHours(9, 0, 0, 0) // Set to 9 AM
        const endDate = new Date(deadlineDate)
        endDate.setHours(10, 0, 0, 0)

        const event = await createCalendarEvent({
          title: `Deadline: ${job.title} at ${job.company}`,
          description: `Application Deadline\n\nPosition: ${job.title}\nCompany: ${job.company}\n${job.url ? `Job URL: ${job.url}` : ''}`,
          startDateTime: deadlineDate.toISOString(),
          endDateTime: endDate.toISOString(),
        })

        results.synced.push({ type: 'deadline', job, googleEventId: event.id })
      }

      // Sync follow-up
      if (options.syncFollowups && job.follow_up_date) {
        const followUpDate = new Date(job.follow_up_date)
        followUpDate.setHours(10, 0, 0, 0) // Set to 10 AM
        const endDate = new Date(followUpDate)
        endDate.setHours(11, 0, 0, 0)

        const event = await createCalendarEvent({
          title: `Follow-up: ${job.title} at ${job.company}`,
          description: `Follow-up Reminder\n\nPosition: ${job.title}\nCompany: ${job.company}\n${job.url ? `Job URL: ${job.url}` : ''}`,
          startDateTime: followUpDate.toISOString(),
          endDateTime: endDate.toISOString(),
        })

        results.synced.push({ type: 'followup', job, googleEventId: event.id })
      }
    } catch (error) {
      console.error(`Failed to sync job ${job.id}:`, error)
      results.failed.push({ job, error: error.message })
    }
  }

  return results
}

// Sync a single job event
export const syncSingleEvent = async (job, eventType) => {
  if (!isGoogleSignedIn()) {
    throw new Error('Not signed in to Google')
  }

  let date, title, description

  switch (eventType) {
    case 'interview':
      if (!job.interview_date) throw new Error('No interview date')
      date = new Date(job.interview_date)
      title = `Interview: ${job.title} at ${job.company}`
      description = `Job Interview\n\nPosition: ${job.title}\nCompany: ${job.company}\nType: ${job.interview_type || 'Video Call'}`
      break
    case 'deadline':
      if (!job.deadline) throw new Error('No deadline')
      date = new Date(job.deadline)
      date.setHours(9, 0, 0, 0)
      title = `Deadline: ${job.title} at ${job.company}`
      description = `Application Deadline\n\nPosition: ${job.title}\nCompany: ${job.company}`
      break
    case 'followup':
      if (!job.follow_up_date) throw new Error('No follow-up date')
      date = new Date(job.follow_up_date)
      date.setHours(10, 0, 0, 0)
      title = `Follow-up: ${job.title} at ${job.company}`
      description = `Follow-up Reminder\n\nPosition: ${job.title}\nCompany: ${job.company}`
      break
    default:
      throw new Error('Invalid event type')
  }

  const endDate = new Date(date)
  endDate.setHours(endDate.getHours() + 1)

  if (job.url) {
    description += `\n\nJob URL: ${job.url}`
  }

  const event = await createCalendarEvent({
    title,
    description,
    startDateTime: date.toISOString(),
    endDateTime: endDate.toISOString(),
  })

  return event
}

export default {
  isGoogleCalendarConfigured,
  initGoogleCalendar,
  isGoogleSignedIn,
  signInGoogle,
  signOutGoogle,
  createCalendarEvent,
  deleteCalendarEvent,
  getCalendarEvents,
  syncJobsToGoogleCalendar,
  syncSingleEvent,
}
