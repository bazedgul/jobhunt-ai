import { useMemo } from 'react'
import { useTheme } from '../../context/ThemeContext'
import { useResumeBuilder } from '../../context/ResumeBuilderContext'
import { getTemplate, getColorTheme, getFontFamily } from '../../lib/resumeBuilder/templates'

function ResumePreview() {
  const { isDark } = useTheme()
  const {
    personalInfo,
    summary,
    experience,
    education,
    skills,
    projects,
    certifications,
    template: templateId,
    colorTheme: themeId,
    fontFamily: fontId,
    layout,
  } = useResumeBuilder()

  const template = useMemo(() => getTemplate(templateId), [templateId])
  const colorTheme = useMemo(() => getColorTheme(themeId), [themeId])
  const fontFamily = useMemo(() => getFontFamily(fontId), [fontId])

  const allSkills = useMemo(() => {
    return [...skills.technical, ...skills.tools, ...skills.soft, ...skills.languages]
  }, [skills])

  // Check if content exists
  const hasContent = personalInfo.fullName || summary || experience.length > 0 || education.length > 0 || allSkills.length > 0

  if (!hasContent) {
    return (
      <div className={`h-full flex items-center justify-center p-8 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
        <div className="text-center">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto mb-3 opacity-50">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <line x1="10" y1="9" x2="8" y2="9"/>
          </svg>
          <p className="text-sm">Start filling in your details to see the preview</p>
        </div>
      </div>
    )
  }

  const headerBgStyle = template.styles.headerStyle === 'accent-bg'
    ? { backgroundColor: colorTheme.primary, color: colorTheme.headerText }
    : {}

  const isTwoColumn = layout === 'two-column'

  return (
    <div className="h-full overflow-y-auto p-6">
      {/* A4 Paper Preview */}
      <div
        className="bg-white shadow-xl mx-auto"
        style={{
          width: '210mm',
          minHeight: '297mm',
          maxWidth: '100%',
          fontFamily: fontFamily.family,
          transform: 'scale(0.75)',
          transformOrigin: 'top center',
        }}
      >
        {/* Header */}
        <div
          className={`p-6 ${template.styles.headerStyle === 'centered' ? 'text-center' : ''}`}
          style={headerBgStyle}
        >
          <h1
            className={`font-bold mb-1 ${
              template.styles.nameSize === 'xxl' ? 'text-3xl' :
              template.styles.nameSize === 'xl' ? 'text-2xl' : 'text-xl'
            }`}
            style={{ color: template.styles.headerStyle === 'accent-bg' ? colorTheme.headerText : colorTheme.text }}
          >
            {personalInfo.fullName || 'Your Name'}
          </h1>
          {personalInfo.headline && (
            <p
              className="text-base mb-2"
              style={{ color: template.styles.headerStyle === 'accent-bg' ? 'rgba(255,255,255,0.9)' : colorTheme.primary }}
            >
              {personalInfo.headline}
            </p>
          )}
          <div
            className="flex flex-wrap gap-3 text-sm"
            style={{
              color: template.styles.headerStyle === 'accent-bg' ? 'rgba(255,255,255,0.8)' : colorTheme.textLight,
              justifyContent: template.styles.headerStyle === 'centered' ? 'center' : 'flex-start'
            }}
          >
            {personalInfo.email && (
              <span className="flex items-center gap-1">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                  <polyline points="22,6 12,13 2,6"/>
                </svg>
                {personalInfo.email}
              </span>
            )}
            {personalInfo.phone && (
              <span className="flex items-center gap-1">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72"/>
                </svg>
                {personalInfo.phone}
              </span>
            )}
            {personalInfo.location && (
              <span className="flex items-center gap-1">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                  <circle cx="12" cy="10" r="3"/>
                </svg>
                {personalInfo.location}
              </span>
            )}
            {personalInfo.linkedin && (
              <span className="flex items-center gap-1">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/>
                  <rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>
                </svg>
                {personalInfo.linkedin.replace(/https?:\/\/(www\.)?linkedin\.com\/in\//i, '')}
              </span>
            )}
            {personalInfo.portfolio && (
              <span className="flex items-center gap-1">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                </svg>
                {personalInfo.portfolio.replace(/https?:\/\/(www\.)?/i, '')}
              </span>
            )}
          </div>
        </div>

        {/* Body */}
        <div className={`p-6 pt-4 ${isTwoColumn ? 'flex gap-6' : ''}`}>
          {isTwoColumn ? (
            <>
              {/* Left Column */}
              <div className="w-1/3 space-y-5">
                {/* Skills */}
                {allSkills.length > 0 && (
                  <ResumeSection title="Skills" color={colorTheme.primary} divider={template.styles.sectionDivider}>
                    <div className="space-y-2">
                      {skills.technical.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-gray-600 mb-1">Technical</p>
                          <div className="flex flex-wrap gap-1">
                            {skills.technical.map((skill, i) => (
                              <span key={i} className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: colorTheme.accent, color: colorTheme.text }}>
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {skills.tools.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-gray-600 mb-1">Tools</p>
                          <div className="flex flex-wrap gap-1">
                            {skills.tools.map((skill, i) => (
                              <span key={i} className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: colorTheme.accent, color: colorTheme.text }}>
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {skills.soft.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-gray-600 mb-1">Soft Skills</p>
                          <p className="text-xs text-gray-700">{skills.soft.join(' • ')}</p>
                        </div>
                      )}
                      {skills.languages.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-gray-600 mb-1">Languages</p>
                          <p className="text-xs text-gray-700">{skills.languages.join(' • ')}</p>
                        </div>
                      )}
                    </div>
                  </ResumeSection>
                )}

                {/* Certifications */}
                {certifications.length > 0 && (
                  <ResumeSection title="Certifications" color={colorTheme.primary} divider={template.styles.sectionDivider}>
                    <div className="space-y-2">
                      {certifications.map((cert) => (
                        <div key={cert.id}>
                          <p className="text-sm font-medium text-gray-800">{cert.name}</p>
                          <p className="text-xs text-gray-600">{cert.issuer}</p>
                          {cert.date && <p className="text-xs text-gray-500">{cert.date}</p>}
                        </div>
                      ))}
                    </div>
                  </ResumeSection>
                )}
              </div>

              {/* Right Column */}
              <div className="w-2/3 space-y-5">
                {/* Summary */}
                {summary && (
                  <ResumeSection title="Summary" color={colorTheme.primary} divider={template.styles.sectionDivider}>
                    <p className="text-xs text-gray-700 leading-relaxed">{summary}</p>
                  </ResumeSection>
                )}

                {/* Experience */}
                {experience.length > 0 && (
                  <ResumeSection title="Experience" color={colorTheme.primary} divider={template.styles.sectionDivider}>
                    <div className="space-y-4">
                      {experience.map((exp) => (
                        <div key={exp.id}>
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="text-sm font-semibold text-gray-800">{exp.title}</p>
                              <p className="text-sm" style={{ color: colorTheme.primary }}>{exp.company}</p>
                            </div>
                            <p className="text-xs text-gray-500 whitespace-nowrap">
                              {exp.startDate} - {exp.current ? 'Present' : exp.endDate}
                            </p>
                          </div>
                          {exp.location && <p className="text-xs text-gray-500">{exp.location}</p>}
                          {exp.bullets?.length > 0 && (
                            <ul className="mt-1.5 space-y-1">
                              {exp.bullets.filter(b => b).map((bullet, i) => (
                                <li key={i} className="text-xs text-gray-700 flex">
                                  <span className="mr-2">•</span>
                                  <span>{bullet}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  </ResumeSection>
                )}

                {/* Education */}
                {education.length > 0 && (
                  <ResumeSection title="Education" color={colorTheme.primary} divider={template.styles.sectionDivider}>
                    <div className="space-y-3">
                      {education.map((edu) => (
                        <div key={edu.id}>
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="text-sm font-semibold text-gray-800">{edu.school}</p>
                              <p className="text-sm text-gray-700">{edu.degree} in {edu.field}</p>
                            </div>
                            <p className="text-xs text-gray-500 whitespace-nowrap">
                              {edu.startDate} - {edu.endDate}
                            </p>
                          </div>
                          {(edu.gpa || edu.honors) && (
                            <p className="text-xs text-gray-600 mt-0.5">
                              {edu.gpa && `GPA: ${edu.gpa}`}
                              {edu.gpa && edu.honors && ' • '}
                              {edu.honors}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </ResumeSection>
                )}

                {/* Projects */}
                {projects.length > 0 && (
                  <ResumeSection title="Projects" color={colorTheme.primary} divider={template.styles.sectionDivider}>
                    <div className="space-y-3">
                      {projects.map((proj) => (
                        <div key={proj.id}>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-gray-800">{proj.name}</p>
                            {proj.link && (
                              <span className="text-xs" style={{ color: colorTheme.primary }}>
                                [{proj.link.replace(/https?:\/\/(www\.)?/i, '').split('/')[0]}]
                              </span>
                            )}
                          </div>
                          {proj.technologies?.length > 0 && (
                            <p className="text-xs text-gray-500">{proj.technologies.join(' • ')}</p>
                          )}
                          {proj.bullets?.length > 0 ? (
                            <ul className="mt-1 space-y-0.5">
                              {proj.bullets.filter(b => b).map((bullet, i) => (
                                <li key={i} className="text-xs text-gray-700 flex">
                                  <span className="mr-2">•</span>
                                  <span>{bullet}</span>
                                </li>
                              ))}
                            </ul>
                          ) : proj.description && (
                            <p className="text-xs text-gray-700 mt-1">{proj.description}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </ResumeSection>
                )}
              </div>
            </>
          ) : (
            /* Single Column Layout */
            <div className="space-y-5">
              {/* Summary */}
              {summary && (
                <ResumeSection title="Summary" color={colorTheme.primary} divider={template.styles.sectionDivider}>
                  <p className="text-xs text-gray-700 leading-relaxed">{summary}</p>
                </ResumeSection>
              )}

              {/* Experience */}
              {experience.length > 0 && (
                <ResumeSection title="Experience" color={colorTheme.primary} divider={template.styles.sectionDivider}>
                  <div className="space-y-4">
                    {experience.map((exp) => (
                      <div key={exp.id}>
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="text-sm font-semibold text-gray-800">{exp.title}</p>
                            <p className="text-sm" style={{ color: colorTheme.primary }}>{exp.company}</p>
                          </div>
                          <p className="text-xs text-gray-500 whitespace-nowrap">
                            {exp.startDate} - {exp.current ? 'Present' : exp.endDate}
                          </p>
                        </div>
                        {exp.location && <p className="text-xs text-gray-500">{exp.location}</p>}
                        {exp.bullets?.length > 0 && (
                          <ul className="mt-1.5 space-y-1">
                            {exp.bullets.filter(b => b).map((bullet, i) => (
                              <li key={i} className="text-xs text-gray-700 flex">
                                <span className="mr-2">•</span>
                                <span>{bullet}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </ResumeSection>
              )}

              {/* Education */}
              {education.length > 0 && (
                <ResumeSection title="Education" color={colorTheme.primary} divider={template.styles.sectionDivider}>
                  <div className="space-y-3">
                    {education.map((edu) => (
                      <div key={edu.id}>
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="text-sm font-semibold text-gray-800">{edu.school}</p>
                            <p className="text-sm text-gray-700">{edu.degree} in {edu.field}</p>
                          </div>
                          <p className="text-xs text-gray-500 whitespace-nowrap">
                            {edu.startDate} - {edu.endDate}
                          </p>
                        </div>
                        {(edu.gpa || edu.honors) && (
                          <p className="text-xs text-gray-600 mt-0.5">
                            {edu.gpa && `GPA: ${edu.gpa}`}
                            {edu.gpa && edu.honors && ' • '}
                            {edu.honors}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </ResumeSection>
              )}

              {/* Skills */}
              {allSkills.length > 0 && (
                <ResumeSection title="Skills" color={colorTheme.primary} divider={template.styles.sectionDivider}>
                  <div className="space-y-2">
                    {skills.technical.length > 0 && (
                      <p className="text-xs text-gray-700">
                        <span className="font-semibold">Technical:</span> {skills.technical.join(', ')}
                      </p>
                    )}
                    {skills.tools.length > 0 && (
                      <p className="text-xs text-gray-700">
                        <span className="font-semibold">Tools:</span> {skills.tools.join(', ')}
                      </p>
                    )}
                    {skills.soft.length > 0 && (
                      <p className="text-xs text-gray-700">
                        <span className="font-semibold">Soft Skills:</span> {skills.soft.join(', ')}
                      </p>
                    )}
                    {skills.languages.length > 0 && (
                      <p className="text-xs text-gray-700">
                        <span className="font-semibold">Languages:</span> {skills.languages.join(', ')}
                      </p>
                    )}
                  </div>
                </ResumeSection>
              )}

              {/* Projects */}
              {projects.length > 0 && (
                <ResumeSection title="Projects" color={colorTheme.primary} divider={template.styles.sectionDivider}>
                  <div className="space-y-3">
                    {projects.map((proj) => (
                      <div key={proj.id}>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-gray-800">{proj.name}</p>
                          {proj.link && (
                            <span className="text-xs" style={{ color: colorTheme.primary }}>
                              [{proj.link.replace(/https?:\/\/(www\.)?/i, '').split('/')[0]}]
                            </span>
                          )}
                        </div>
                        {proj.technologies?.length > 0 && (
                          <p className="text-xs text-gray-500">{proj.technologies.join(' • ')}</p>
                        )}
                        {proj.bullets?.length > 0 ? (
                          <ul className="mt-1 space-y-0.5">
                            {proj.bullets.filter(b => b).map((bullet, i) => (
                              <li key={i} className="text-xs text-gray-700 flex">
                                <span className="mr-2">•</span>
                                <span>{bullet}</span>
                              </li>
                            ))}
                          </ul>
                        ) : proj.description && (
                          <p className="text-xs text-gray-700 mt-1">{proj.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </ResumeSection>
              )}

              {/* Certifications */}
              {certifications.length > 0 && (
                <ResumeSection title="Certifications" color={colorTheme.primary} divider={template.styles.sectionDivider}>
                  <div className="space-y-2">
                    {certifications.map((cert) => (
                      <div key={cert.id} className="flex justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-800">{cert.name}</p>
                          <p className="text-xs text-gray-600">{cert.issuer}</p>
                        </div>
                        {cert.date && <p className="text-xs text-gray-500">{cert.date}</p>}
                      </div>
                    ))}
                  </div>
                </ResumeSection>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Section Component
function ResumeSection({ title, children, color, divider }) {
  return (
    <div>
      <h2
        className="text-sm font-bold uppercase tracking-wide mb-2 pb-1"
        style={{
          color: color,
          borderBottom: divider === 'line' ? `2px solid ${color}` :
                        divider === 'double-line' ? `3px double ${color}` : 'none'
        }}
      >
        {title}
      </h2>
      {children}
    </div>
  )
}

export default ResumePreview
