/**
 * Meeting Booking Modal
 * Book meetings with prospects using Google Calendar
 */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../../context/ThemeContext'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase'
import {
  createMeetingInCalendar,
  getAvailableSlots,
  sendMeetingConfirmationEmail,
} from '../../../lib/intentPrediction/meetingBooker'
import { useGmail } from '../../../context/GmailContext'

const Icons = {
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  calendar: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  clock: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  send: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  loader: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="animate-spin">
      <line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/>
      <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"/><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"/>
      <line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/>
      <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"/><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"/>
    </svg>
  ),
}

const durations = [
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 45, label: '45 min' },
  { value: 60, label: '1 hour' },
]

function MeetingBookingModal({ isOpen, onClose, outreach, onRefresh }) {
  const { isDark } = useTheme()
  const { user } = useAuth()
  const { accessToken, connectedEmail } = useGmail()

  const [step, setStep] = useState('select') // select, confirm, success
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [duration, setDuration] = useState(30)
  const [availableSlots, setAvailableSlots] = useState([])
  const [isLoadingSlots, setIsLoadingSlots] = useState(true)
  const [isBooking, setIsBooking] = useState(false)
  const [meetingTitle, setMeetingTitle] = useState('')
  const [meetingNotes, setMeetingNotes] = useState('')
  const [bookingResult, setBookingResult] = useState(null)

  useEffect(() => {
    if (isOpen && outreach) {
      loadAvailableSlots()
      setMeetingTitle(`Discovery Call - ${outreach.company?.company_name || 'Prospect'}`)
      setMeetingNotes(`Meeting with ${outreach.contact?.name} from ${outreach.company?.company_name}`)
      setStep('select')
      setSelectedSlot(null)
      setBookingResult(null)
    }
  }, [isOpen, outreach])

  const loadAvailableSlots = async () => {
    setIsLoadingSlots(true)
    try {
      const startDate = new Date()
      const endDate = new Date()
      endDate.setDate(endDate.getDate() + 7) // Next 7 days

      const slots = await getAvailableSlots({
        startDate,
        endDate,
        slotDuration: duration,
      })

      setAvailableSlots(slots)
    } catch (error) {
      console.error('Error loading slots:', error)
    } finally {
      setIsLoadingSlots(false)
    }
  }

  useEffect(() => {
    if (isOpen) {
      loadAvailableSlots()
    }
  }, [duration])

  if (!isOpen || !outreach) return null

  const handleSelectSlot = (slot) => {
    setSelectedSlot(slot)
    setStep('confirm')
  }

  const handleBookMeeting = async () => {
    if (!selectedSlot) return

    setIsBooking(true)
    setBookingResult(null)

    try {
      // Create calendar event
      const calendarResult = await createMeetingInCalendar({
        title: meetingTitle,
        description: meetingNotes,
        startDateTime: selectedSlot.start,
        durationMinutes: duration,
        attendeeEmail: outreach.contact?.email,
        attendeeName: outreach.contact?.name,
      })

      if (!calendarResult.success) {
        setBookingResult({ success: false, error: calendarResult.error })
        return
      }

      // Save meeting to database
      await supabase
        .from('intent_meetings')
        .insert({
          user_id: user.id,
          outreach_id: outreach.id,
          company_id: outreach.company_id,
          contact_id: outreach.contact_id,
          calendar_event_id: calendarResult.eventId,
          meeting_link: calendarResult.meetingLink,
          scheduled_at: selectedSlot.start,
          duration_minutes: duration,
          title: meetingTitle,
          notes: meetingNotes,
          status: 'scheduled',
        })

      // Update outreach status
      await supabase
        .from('intent_outreach')
        .update({
          status: 'meeting_scheduled',
          meeting_scheduled_at: selectedSlot.start,
          updated_at: new Date().toISOString(),
        })
        .eq('id', outreach.id)

      // Send confirmation email
      if (accessToken && connectedEmail) {
        await sendMeetingConfirmationEmail({
          contact: outreach.contact,
          company: outreach.company,
          meetingDetails: {
            title: meetingTitle,
            dateTime: selectedSlot.start,
            duration,
            meetingLink: calendarResult.htmlLink || calendarResult.meetingLink,
          },
          accessToken,
          userEmail: connectedEmail,
        })
      }

      setBookingResult({ success: true })
      setStep('success')

      setTimeout(() => {
        onClose()
        onRefresh()
      }, 2000)

    } catch (error) {
      setBookingResult({ success: false, error: error.message })
    } finally {
      setIsBooking(false)
    }
  }

  const formatDate = (dateStr) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })
  }

  const formatTime = (dateStr) => {
    const date = new Date(dateStr)
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // Group slots by date
  const slotsByDate = availableSlots.reduce((acc, slot) => {
    const dateKey = formatDate(slot.start)
    if (!acc[dateKey]) acc[dateKey] = []
    acc[dateKey].push(slot)
    return acc
  }, {})

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/50"
          onClick={onClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className={`
            relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl
            ${isDark ? 'bg-gray-800' : 'bg-white'}
          `}
        >
          {/* Header */}
          <div className={`
            sticky top-0 flex items-center justify-between p-4 border-b
            ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}
          `}>
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-xl ${isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-600'}`}>
                {Icons.calendar}
              </div>
              <div>
                <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Book Meeting
                </h2>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {outreach.contact?.name} - {outreach.company?.company_name}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
            >
              {Icons.x}
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            {step === 'select' && (
              <>
                {/* Duration Selector */}
                <div className="mb-6">
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Meeting Duration
                  </label>
                  <div className="flex gap-2">
                    {durations.map((d) => (
                      <button
                        key={d.value}
                        onClick={() => setDuration(d.value)}
                        className={`
                          px-4 py-2 rounded-lg text-sm font-medium transition-colors
                          ${duration === d.value
                            ? 'bg-indigo-500 text-white'
                            : isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }
                        `}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Available Slots */}
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Available Times
                  </label>

                  {isLoadingSlots ? (
                    <div className="flex items-center justify-center py-8">
                      {Icons.loader}
                      <span className={`ml-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        Loading available slots...
                      </span>
                    </div>
                  ) : Object.keys(slotsByDate).length > 0 ? (
                    <div className="space-y-4 max-h-64 overflow-y-auto">
                      {Object.entries(slotsByDate).map(([date, slots]) => (
                        <div key={date}>
                          <p className={`text-sm font-medium mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {date}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {slots.map((slot, idx) => (
                              <button
                                key={idx}
                                onClick={() => handleSelectSlot(slot)}
                                className={`
                                  px-3 py-2 rounded-lg text-sm transition-colors
                                  ${isDark
                                    ? 'bg-gray-700 text-gray-300 hover:bg-indigo-500 hover:text-white'
                                    : 'bg-gray-100 text-gray-700 hover:bg-indigo-500 hover:text-white'
                                  }
                                `}
                              >
                                {formatTime(slot.start)}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className={`text-center py-8 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      No available slots found. Please check your Google Calendar settings.
                    </div>
                  )}
                </div>
              </>
            )}

            {step === 'confirm' && selectedSlot && (
              <div className="space-y-4">
                {/* Selected Time */}
                <div className={`
                  p-4 rounded-lg
                  ${isDark ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-indigo-50 border-indigo-200'} border
                `}>
                  <div className="flex items-center gap-2 mb-2">
                    {Icons.clock}
                    <span className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {formatDate(selectedSlot.start)} at {formatTime(selectedSlot.start)}
                    </span>
                  </div>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Duration: {duration} minutes
                  </p>
                </div>

                {/* Meeting Title */}
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Meeting Title
                  </label>
                  <input
                    type="text"
                    value={meetingTitle}
                    onChange={(e) => setMeetingTitle(e.target.value)}
                    className={`
                      w-full px-3 py-2 rounded-lg border
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-200 text-gray-900'
                      }
                    `}
                  />
                </div>

                {/* Notes */}
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Notes (optional)
                  </label>
                  <textarea
                    value={meetingNotes}
                    onChange={(e) => setMeetingNotes(e.target.value)}
                    rows={3}
                    className={`
                      w-full px-3 py-2 rounded-lg border resize-none
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-200 text-gray-900'
                      }
                    `}
                  />
                </div>

                {bookingResult && !bookingResult.success && (
                  <div className={`p-3 rounded-lg ${isDark ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-700'}`}>
                    Error: {bookingResult.error}
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setStep('select')}
                    className={`flex-1 px-4 py-2 rounded-lg ${isDark ? 'text-gray-400 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-100'}`}
                  >
                    Back
                  </button>
                  <button
                    onClick={handleBookMeeting}
                    disabled={isBooking}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium bg-green-500 text-white hover:bg-green-600 disabled:opacity-50"
                  >
                    {isBooking ? Icons.loader : Icons.check}
                    {isBooking ? 'Booking...' : 'Confirm Booking'}
                  </button>
                </div>
              </div>
            )}

            {step === 'success' && (
              <div className="text-center py-8">
                <div className={`
                  w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4
                  ${isDark ? 'bg-green-500/20' : 'bg-green-100'}
                `}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-500">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </div>
                <h3 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Meeting Booked!
                </h3>
                <p className={isDark ? 'text-gray-400' : 'text-gray-500'}>
                  Calendar invite sent to {outreach.contact?.email}
                </p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

export default MeetingBookingModal
