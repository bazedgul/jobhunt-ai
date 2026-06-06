import { Document, Page, Text, View, StyleSheet, pdf, Link } from '@react-pdf/renderer'
import { saveAs } from 'file-saver'
import { getColorTheme, PDF_FONTS } from '../../../lib/resumeBuilder/templates'

// Create styles
const createStyles = (colorTheme, fontId) => {
  const theme = getColorTheme(colorTheme)
  const fonts = PDF_FONTS[fontId] || PDF_FONTS.inter

  return StyleSheet.create({
    page: {
      padding: 40,
      fontFamily: fonts.family,
      fontSize: 10,
      color: '#1f2937',
    },
    header: {
      marginBottom: 16,
    },
    headerAccent: {
      backgroundColor: theme.primary,
      padding: 20,
      marginBottom: 0,
      marginTop: -40,
      marginLeft: -40,
      marginRight: -40,
    },
    name: {
      fontSize: 24,
      fontFamily: fonts.bold,
      marginBottom: 4,
    },
    nameWhite: {
      color: '#ffffff',
    },
    nameColored: {
      color: theme.text,
    },
    headline: {
      fontSize: 12,
      marginBottom: 8,
    },
    headlineWhite: {
      color: 'rgba(255,255,255,0.9)',
    },
    headlineColored: {
      color: theme.primary,
    },
    contactRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      fontSize: 9,
    },
    contactRowWhite: {
      color: 'rgba(255,255,255,0.8)',
    },
    contactRowGray: {
      color: '#6b7280',
    },
    contactItem: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    body: {
      flexDirection: 'row',
      gap: 24,
    },
    bodySingle: {
      flexDirection: 'column',
    },
    leftColumn: {
      width: '30%',
    },
    rightColumn: {
      width: '70%',
    },
    fullColumn: {
      width: '100%',
    },
    section: {
      marginBottom: 16,
    },
    sectionTitle: {
      fontSize: 11,
      fontFamily: fonts.bold,
      color: theme.primary,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: 8,
      paddingBottom: 4,
      borderBottomWidth: 2,
      borderBottomColor: theme.primary,
    },
    text: {
      fontSize: 9,
      lineHeight: 1.4,
      color: '#374151',
    },
    textSmall: {
      fontSize: 8,
      color: '#6b7280',
    },
    bold: {
      fontFamily: fonts.bold,
    },
    experienceItem: {
      marginBottom: 12,
    },
    experienceHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 2,
    },
    jobTitle: {
      fontSize: 10,
      fontFamily: fonts.bold,
      color: '#1f2937',
    },
    company: {
      fontSize: 10,
      color: theme.primary,
    },
    date: {
      fontSize: 8,
      color: '#6b7280',
    },
    location: {
      fontSize: 8,
      color: '#6b7280',
      marginBottom: 4,
    },
    bulletList: {
      marginTop: 4,
    },
    bulletItem: {
      flexDirection: 'row',
      marginBottom: 2,
    },
    bullet: {
      width: 8,
      fontSize: 9,
      color: '#6b7280',
    },
    bulletText: {
      flex: 1,
      fontSize: 9,
      color: '#374151',
      lineHeight: 1.4,
    },
    skillCategory: {
      marginBottom: 6,
    },
    skillCategoryLabel: {
      fontSize: 8,
      fontFamily: fonts.bold,
      color: '#4b5563',
      marginBottom: 2,
    },
    skillTags: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 4,
    },
    skillTag: {
      backgroundColor: theme.accent,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 3,
      fontSize: 8,
      color: theme.text,
    },
    skillsInline: {
      fontSize: 9,
      color: '#374151',
    },
    educationItem: {
      marginBottom: 8,
    },
    certItem: {
      marginBottom: 6,
    },
    projectItem: {
      marginBottom: 10,
    },
    projectHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: 2,
    },
    projectName: {
      fontSize: 10,
      fontFamily: fonts.bold,
      color: '#1f2937',
    },
    projectLink: {
      fontSize: 8,
      color: theme.primary,
    },
    techStack: {
      fontSize: 8,
      color: '#6b7280',
      marginBottom: 4,
    },
    link: {
      color: theme.primary,
      textDecoration: 'none',
    },
  })
}

// PDF Document Component
const ResumePDF = ({ data, layout = 'two-column' }) => {
  const { personalInfo, summary, experience, education, skills, projects, certifications, colorTheme, fontFamily } = data
  const styles = createStyles(colorTheme, fontFamily)
  const theme = getColorTheme(colorTheme)
  const isTwoColumn = layout === 'two-column'

  const allSkills = [...(skills.technical || []), ...(skills.tools || []), ...(skills.soft || []), ...(skills.languages || [])]
  const hasSkills = allSkills.length > 0

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={[styles.header, styles.headerAccent]}>
          <Text style={[styles.name, styles.nameWhite]}>
            {personalInfo.fullName || 'Your Name'}
          </Text>
          {personalInfo.headline && (
            <Text style={[styles.headline, styles.headlineWhite]}>
              {personalInfo.headline}
            </Text>
          )}
          <View style={[styles.contactRow, styles.contactRowWhite]}>
            {personalInfo.email && <Text>{personalInfo.email}</Text>}
            {personalInfo.phone && <Text>{personalInfo.phone}</Text>}
            {personalInfo.location && <Text>{personalInfo.location}</Text>}
            {personalInfo.linkedin && (
              <Text>{personalInfo.linkedin.replace(/https?:\/\/(www\.)?linkedin\.com\/in\//i, 'linkedin.com/in/')}</Text>
            )}
            {personalInfo.portfolio && (
              <Text>{personalInfo.portfolio.replace(/https?:\/\/(www\.)?/i, '')}</Text>
            )}
          </View>
        </View>

        {/* Body */}
        <View style={[styles.body, !isTwoColumn && styles.bodySingle]}>
          {isTwoColumn ? (
            <>
              {/* Left Column */}
              <View style={styles.leftColumn}>
                {/* Skills */}
                {hasSkills && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Skills</Text>
                    {skills.technical?.length > 0 && (
                      <View style={styles.skillCategory}>
                        <Text style={styles.skillCategoryLabel}>Technical</Text>
                        <View style={styles.skillTags}>
                          {skills.technical.map((skill, i) => (
                            <Text key={i} style={styles.skillTag}>{skill}</Text>
                          ))}
                        </View>
                      </View>
                    )}
                    {skills.tools?.length > 0 && (
                      <View style={styles.skillCategory}>
                        <Text style={styles.skillCategoryLabel}>Tools</Text>
                        <View style={styles.skillTags}>
                          {skills.tools.map((skill, i) => (
                            <Text key={i} style={styles.skillTag}>{skill}</Text>
                          ))}
                        </View>
                      </View>
                    )}
                    {skills.soft?.length > 0 && (
                      <View style={styles.skillCategory}>
                        <Text style={styles.skillCategoryLabel}>Soft Skills</Text>
                        <Text style={styles.skillsInline}>{skills.soft.join(' • ')}</Text>
                      </View>
                    )}
                    {skills.languages?.length > 0 && (
                      <View style={styles.skillCategory}>
                        <Text style={styles.skillCategoryLabel}>Languages</Text>
                        <Text style={styles.skillsInline}>{skills.languages.join(' • ')}</Text>
                      </View>
                    )}
                  </View>
                )}

                {/* Certifications */}
                {certifications?.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Certifications</Text>
                    {certifications.map((cert) => (
                      <View key={cert.id} style={styles.certItem}>
                        <Text style={[styles.text, styles.bold]}>{cert.name}</Text>
                        <Text style={styles.textSmall}>{cert.issuer}</Text>
                        {cert.date && <Text style={styles.textSmall}>{cert.date}</Text>}
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* Right Column */}
              <View style={styles.rightColumn}>
                {/* Summary */}
                {summary && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Summary</Text>
                    <Text style={styles.text}>{summary}</Text>
                  </View>
                )}

                {/* Experience */}
                {experience?.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Experience</Text>
                    {experience.map((exp) => (
                      <View key={exp.id} style={styles.experienceItem}>
                        <View style={styles.experienceHeader}>
                          <View>
                            <Text style={styles.jobTitle}>{exp.title}</Text>
                            <Text style={styles.company}>{exp.company}</Text>
                          </View>
                          <Text style={styles.date}>
                            {exp.startDate} - {exp.current ? 'Present' : exp.endDate}
                          </Text>
                        </View>
                        {exp.location && <Text style={styles.location}>{exp.location}</Text>}
                        {exp.bullets?.length > 0 && (
                          <View style={styles.bulletList}>
                            {exp.bullets.filter(b => b).map((bullet, i) => (
                              <View key={i} style={styles.bulletItem}>
                                <Text style={styles.bullet}>•</Text>
                                <Text style={styles.bulletText}>{bullet}</Text>
                              </View>
                            ))}
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                )}

                {/* Education */}
                {education?.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Education</Text>
                    {education.map((edu) => (
                      <View key={edu.id} style={styles.educationItem}>
                        <View style={styles.experienceHeader}>
                          <View>
                            <Text style={styles.jobTitle}>{edu.school}</Text>
                            <Text style={styles.text}>{edu.degree} in {edu.field}</Text>
                          </View>
                          <Text style={styles.date}>{edu.startDate} - {edu.endDate}</Text>
                        </View>
                        {(edu.gpa || edu.honors) && (
                          <Text style={styles.textSmall}>
                            {edu.gpa && `GPA: ${edu.gpa}`}
                            {edu.gpa && edu.honors && ' • '}
                            {edu.honors}
                          </Text>
                        )}
                      </View>
                    ))}
                  </View>
                )}

                {/* Projects */}
                {projects?.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Projects</Text>
                    {projects.map((proj) => (
                      <View key={proj.id} style={styles.projectItem}>
                        <View style={styles.projectHeader}>
                          <Text style={styles.projectName}>{proj.name}</Text>
                          {proj.link && (
                            <Text style={styles.projectLink}>
                              [{proj.link.replace(/https?:\/\/(www\.)?/i, '').split('/')[0]}]
                            </Text>
                          )}
                        </View>
                        {proj.technologies?.length > 0 && (
                          <Text style={styles.techStack}>{proj.technologies.join(' • ')}</Text>
                        )}
                        {proj.bullets?.length > 0 ? (
                          <View style={styles.bulletList}>
                            {proj.bullets.filter(b => b).map((bullet, i) => (
                              <View key={i} style={styles.bulletItem}>
                                <Text style={styles.bullet}>•</Text>
                                <Text style={styles.bulletText}>{bullet}</Text>
                              </View>
                            ))}
                          </View>
                        ) : proj.description && (
                          <Text style={styles.text}>{proj.description}</Text>
                        )}
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </>
          ) : (
            /* Single Column Layout */
            <View style={styles.fullColumn}>
              {/* Summary */}
              {summary && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Summary</Text>
                  <Text style={styles.text}>{summary}</Text>
                </View>
              )}

              {/* Experience */}
              {experience?.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Experience</Text>
                  {experience.map((exp) => (
                    <View key={exp.id} style={styles.experienceItem}>
                      <View style={styles.experienceHeader}>
                        <View>
                          <Text style={styles.jobTitle}>{exp.title}</Text>
                          <Text style={styles.company}>{exp.company}</Text>
                        </View>
                        <Text style={styles.date}>
                          {exp.startDate} - {exp.current ? 'Present' : exp.endDate}
                        </Text>
                      </View>
                      {exp.location && <Text style={styles.location}>{exp.location}</Text>}
                      {exp.bullets?.length > 0 && (
                        <View style={styles.bulletList}>
                          {exp.bullets.filter(b => b).map((bullet, i) => (
                            <View key={i} style={styles.bulletItem}>
                              <Text style={styles.bullet}>•</Text>
                              <Text style={styles.bulletText}>{bullet}</Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              )}

              {/* Education */}
              {education?.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Education</Text>
                  {education.map((edu) => (
                    <View key={edu.id} style={styles.educationItem}>
                      <View style={styles.experienceHeader}>
                        <View>
                          <Text style={styles.jobTitle}>{edu.school}</Text>
                          <Text style={styles.text}>{edu.degree} in {edu.field}</Text>
                        </View>
                        <Text style={styles.date}>{edu.startDate} - {edu.endDate}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {/* Skills */}
              {hasSkills && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Skills</Text>
                  {skills.technical?.length > 0 && (
                    <Text style={styles.text}>
                      <Text style={styles.bold}>Technical: </Text>
                      {skills.technical.join(', ')}
                    </Text>
                  )}
                  {skills.tools?.length > 0 && (
                    <Text style={styles.text}>
                      <Text style={styles.bold}>Tools: </Text>
                      {skills.tools.join(', ')}
                    </Text>
                  )}
                  {skills.soft?.length > 0 && (
                    <Text style={styles.text}>
                      <Text style={styles.bold}>Soft Skills: </Text>
                      {skills.soft.join(', ')}
                    </Text>
                  )}
                  {skills.languages?.length > 0 && (
                    <Text style={styles.text}>
                      <Text style={styles.bold}>Languages: </Text>
                      {skills.languages.join(', ')}
                    </Text>
                  )}
                </View>
              )}

              {/* Projects */}
              {projects?.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Projects</Text>
                  {projects.map((proj) => (
                    <View key={proj.id} style={styles.projectItem}>
                      <View style={styles.projectHeader}>
                        <Text style={styles.projectName}>{proj.name}</Text>
                      </View>
                      {proj.technologies?.length > 0 && (
                        <Text style={styles.techStack}>{proj.technologies.join(' • ')}</Text>
                      )}
                      {proj.bullets?.length > 0 ? (
                        <View style={styles.bulletList}>
                          {proj.bullets.filter(b => b).map((bullet, i) => (
                            <View key={i} style={styles.bulletItem}>
                              <Text style={styles.bullet}>•</Text>
                              <Text style={styles.bulletText}>{bullet}</Text>
                            </View>
                          ))}
                        </View>
                      ) : proj.description && (
                        <Text style={styles.text}>{proj.description}</Text>
                      )}
                    </View>
                  ))}
                </View>
              )}

              {/* Certifications */}
              {certifications?.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Certifications</Text>
                  {certifications.map((cert) => (
                    <View key={cert.id} style={styles.certItem}>
                      <View style={styles.experienceHeader}>
                        <Text style={[styles.text, styles.bold]}>{cert.name}</Text>
                        {cert.date && <Text style={styles.date}>{cert.date}</Text>}
                      </View>
                      <Text style={styles.textSmall}>{cert.issuer}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>
      </Page>
    </Document>
  )
}

// Export function
export const downloadResumePDF = async (resumeData, layout = 'two-column') => {
  const doc = <ResumePDF data={resumeData} layout={layout} />
  const blob = await pdf(doc).toBlob()
  const fileName = resumeData.personalInfo?.fullName
    ? `${resumeData.personalInfo.fullName.replace(/\s+/g, '_')}_Resume.pdf`
    : 'Resume.pdf'
  saveAs(blob, fileName)
}

export default ResumePDF
