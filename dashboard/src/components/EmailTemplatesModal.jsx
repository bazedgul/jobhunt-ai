import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

const EMAIL_TEMPLATES = [
  {
    id: 'followUp',
    name: 'Follow-up Email',
    icon: '📧',
    subject: 'Following Up on My Application - [Job Title] Position',
    body: `Dear [Hiring Manager Name],

I hope this email finds you well. I recently applied for the [Job Title] position at [Company Name] and wanted to follow up on my application.

I am very excited about the opportunity to join your team and contribute to [Company Name]'s mission. My experience in [Your Key Skill] and passion for [Industry/Field] make me confident that I would be a valuable addition to your organization.

I would welcome the opportunity to discuss how my skills and experience align with your needs. Please let me know if there's any additional information I can provide.

Thank you for your time and consideration.

Best regards,
[Your Name]
[Your Phone]
[Your Email]`
  },
  {
    id: 'thankYou',
    name: 'Thank You (Post-Interview)',
    icon: '🙏',
    subject: 'Thank You for the Interview - [Job Title] Position',
    body: `Dear [Interviewer Name],

Thank you so much for taking the time to meet with me today to discuss the [Job Title] position at [Company Name]. I truly enjoyed learning more about the role and your team.

Our conversation about [Specific Topic Discussed] was particularly exciting, and I'm even more enthusiastic about the opportunity to contribute to [Company Name]. I believe my experience in [Relevant Skill/Experience] would allow me to make a meaningful impact.

Please don't hesitate to reach out if you need any additional information from me. I look forward to hearing from you about the next steps.

Thank you again for the opportunity.

Best regards,
[Your Name]`
  },
  {
    id: 'acceptance',
    name: 'Job Offer Acceptance',
    icon: '✅',
    subject: 'Acceptance of Job Offer - [Job Title]',
    body: `Dear [Hiring Manager Name],

I am thrilled to formally accept the offer for the [Job Title] position at [Company Name]. I am excited to join your team and contribute to the company's success.

As discussed, I understand that:
- My starting date will be [Start Date]
- My starting salary will be [Salary]
- [Any other agreed terms]

I am looking forward to completing the onboarding process and beginning my journey with [Company Name]. Please let me know if there are any documents or information you need from me before my start date.

Thank you for this wonderful opportunity. I am eager to get started!

Best regards,
[Your Name]`
  },
  {
    id: 'withdrawal',
    name: 'Application Withdrawal',
    icon: '🚪',
    subject: 'Withdrawal of Application - [Job Title] Position',
    body: `Dear [Hiring Manager Name],

I hope this email finds you well. I am writing to formally withdraw my application for the [Job Title] position at [Company Name].

After careful consideration, I have decided to pursue another opportunity that more closely aligns with my current career goals. This was not an easy decision, as I have great respect for [Company Name] and the work your team does.

I sincerely appreciate the time you and your team invested in considering my application. I hope our paths may cross again in the future.

Thank you for your understanding.

Best regards,
[Your Name]`
  },
  {
    id: 'rejection',
    name: 'Response to Rejection',
    icon: '💪',
    subject: 'Re: [Job Title] Application Update',
    body: `Dear [Hiring Manager Name],

Thank you for taking the time to inform me about your decision regarding the [Job Title] position. While I am disappointed, I appreciate the opportunity to have been considered.

I remain very interested in [Company Name] and would welcome the opportunity to be considered for future positions that match my qualifications. If possible, I would greatly appreciate any feedback you could share about my application or interview.

Thank you again for your time and consideration. I wish you and the team continued success.

Best regards,
[Your Name]`
  },
  {
    id: 'networking',
    name: 'Networking/Referral Request',
    icon: '🤝',
    subject: 'Quick Question About [Company Name]',
    body: `Hi [Contact Name],

I hope you're doing well! I noticed that you work at [Company Name], and I'm very interested in the [Job Title] position they have open.

I was wondering if you might have a few minutes to chat about your experience at the company? I'd love to learn more about the culture and what it's like to work there.

Also, if you feel comfortable, I would greatly appreciate a referral or any advice you might have about the application process.

No pressure at all - I completely understand if you're too busy. Either way, I hope we can catch up soon!

Best,
[Your Name]`
  },
]

const Icons = {
  close: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  copy: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
    </svg>
  ),
  check: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  edit: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  ),
}

const EmailTemplatesModal = ({ isOpen, onClose, job }) => {
  const { isDark } = useTheme()
  const [selectedTemplate, setSelectedTemplate] = useState(null)
  const [editedSubject, setEditedSubject] = useState('')
  const [editedBody, setEditedBody] = useState('')
  const [copied, setCopied] = useState(null)

  if (!isOpen) return null

  const handleSelectTemplate = (template) => {
    setSelectedTemplate(template)
    // Replace placeholders with job info if available
    let subject = template.subject
    let body = template.body

    if (job) {
      subject = subject.replace('[Job Title]', job.title || '[Job Title]')
      body = body.replace(/\[Job Title\]/g, job.title || '[Job Title]')
      body = body.replace(/\[Company Name\]/g, job.company || '[Company Name]')
    }

    setEditedSubject(subject)
    setEditedBody(body)
  }

  const copyToClipboard = async (type) => {
    const text = type === 'subject' ? editedSubject : editedBody
    try {
      await navigator.clipboard.writeText(text)
      setCopied(type)
      setTimeout(() => setCopied(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const copyAll = async () => {
    const text = `Subject: ${editedSubject}\n\n${editedBody}`
    try {
      await navigator.clipboard.writeText(text)
      setCopied('all')
      setTimeout(() => setCopied(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />

          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className={`w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col rounded-xl border shadow-2xl pointer-events-auto ${
                isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
              }`}
            >
              {/* Header */}
              <div className={`flex items-center justify-between p-5 border-b shrink-0 ${
                isDark ? 'border-white/10' : 'border-black/10'
              }`}>
                <div>
                  <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Email Templates
                  </h2>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Professional templates for your job search
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className={`p-2 rounded-lg transition-colors ${
                    isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-black/10 text-gray-500'
                  }`}
                >
                  {Icons.close}
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-hidden flex">
                {/* Template List */}
                <div className={`w-64 shrink-0 border-r overflow-y-auto p-3 ${
                  isDark ? 'border-white/10' : 'border-black/10'
                }`}>
                  <div className="space-y-1">
                    {EMAIL_TEMPLATES.map((template) => (
                      <button
                        key={template.id}
                        onClick={() => handleSelectTemplate(template)}
                        className={`w-full text-left p-3 rounded-lg transition-colors ${
                          selectedTemplate?.id === template.id
                            ? isDark
                              ? 'bg-neon-cyan/10 text-neon-cyan'
                              : 'bg-cyan-50 text-cyan-700'
                            : isDark
                              ? 'hover:bg-white/5 text-gray-300'
                              : 'hover:bg-gray-50 text-gray-700'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{template.icon}</span>
                          <span className="text-sm font-medium">{template.name}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Template Preview/Edit */}
                <div className="flex-1 overflow-y-auto p-5">
                  {selectedTemplate ? (
                    <div className="space-y-4">
                      {/* Subject */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                            Subject Line
                          </label>
                          <button
                            onClick={() => copyToClipboard('subject')}
                            className={`text-xs flex items-center gap-1 px-2 py-1 rounded ${
                              copied === 'subject'
                                ? 'bg-green-500/10 text-green-400'
                                : isDark
                                  ? 'bg-white/5 text-gray-400 hover:bg-white/10'
                                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            {copied === 'subject' ? Icons.check : Icons.copy}
                            {copied === 'subject' ? 'Copied!' : 'Copy'}
                          </button>
                        </div>
                        <input
                          type="text"
                          value={editedSubject}
                          onChange={(e) => setEditedSubject(e.target.value)}
                          className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none ${
                            isDark
                              ? 'bg-white/5 border-white/10 text-white focus:border-neon-cyan/50'
                              : 'bg-gray-50 border-gray-200 text-gray-900 focus:border-cyan-500'
                          }`}
                        />
                      </div>

                      {/* Body */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                            Email Body
                          </label>
                          <button
                            onClick={() => copyToClipboard('body')}
                            className={`text-xs flex items-center gap-1 px-2 py-1 rounded ${
                              copied === 'body'
                                ? 'bg-green-500/10 text-green-400'
                                : isDark
                                  ? 'bg-white/5 text-gray-400 hover:bg-white/10'
                                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            {copied === 'body' ? Icons.check : Icons.copy}
                            {copied === 'body' ? 'Copied!' : 'Copy'}
                          </button>
                        </div>
                        <textarea
                          value={editedBody}
                          onChange={(e) => setEditedBody(e.target.value)}
                          rows={15}
                          className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none resize-none ${
                            isDark
                              ? 'bg-white/5 border-white/10 text-white focus:border-neon-cyan/50'
                              : 'bg-gray-50 border-gray-200 text-gray-900 focus:border-cyan-500'
                          }`}
                        />
                      </div>

                      {/* Tips */}
                      <div className={`p-3 rounded-lg text-xs ${
                        isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-50 text-gray-500'
                      }`}>
                        <strong>Tip:</strong> Replace bracketed placeholders [Like This] with your actual information before sending.
                      </div>
                    </div>
                  ) : (
                    <div className="h-full flex items-center justify-center">
                      <div className="text-center">
                        <div className="text-4xl mb-3">📧</div>
                        <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          Select a template to get started
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              {selectedTemplate && (
                <div className={`flex items-center justify-end gap-3 p-5 border-t shrink-0 ${
                  isDark ? 'border-white/10' : 'border-black/10'
                }`}>
                  <button
                    onClick={onClose}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isDark
                        ? 'bg-white/5 text-white hover:bg-white/10'
                        : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                    }`}
                  >
                    Close
                  </button>
                  <button
                    onClick={copyAll}
                    className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${
                      copied === 'all'
                        ? 'bg-green-500/20 text-green-400'
                        : isDark
                          ? 'bg-neon-cyan text-black hover:bg-neon-cyan/90'
                          : 'bg-cyan-600 text-white hover:bg-cyan-700'
                    }`}
                  >
                    {copied === 'all' ? Icons.check : Icons.copy}
                    {copied === 'all' ? 'Copied All!' : 'Copy All'}
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}

export default EmailTemplatesModal
