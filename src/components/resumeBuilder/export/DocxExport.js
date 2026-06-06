import {
  Document,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
  Packer,
  Tab,
  TabStopType,
  TabStopPosition,
} from 'docx'
import { saveAs } from 'file-saver'
import { getColorTheme, DOCX_FONTS } from '../../../lib/resumeBuilder/templates'

// Convert hex to RGB for docx
const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16),
  } : { r: 0, g: 0, b: 0 }
}

// Create DOCX document
const createResumeDocx = (resumeData, layout = 'two-column') => {
  const { personalInfo, summary, experience, education, skills, projects, certifications, colorTheme, fontFamily } = resumeData
  const theme = getColorTheme(colorTheme)
  const font = DOCX_FONTS[fontFamily] || DOCX_FONTS.inter
  const primaryColor = theme.primary.replace('#', '')

  const allSkills = [
    ...(skills.technical || []),
    ...(skills.tools || []),
    ...(skills.soft || []),
    ...(skills.languages || []),
  ]

  // Helper to create section title
  const createSectionTitle = (title) => {
    return new Paragraph({
      children: [
        new TextRun({
          text: title.toUpperCase(),
          bold: true,
          size: 22,
          font: font,
          color: primaryColor,
        }),
      ],
      spacing: { before: 300, after: 100 },
      border: {
        bottom: {
          color: primaryColor,
          space: 1,
          style: BorderStyle.SINGLE,
          size: 12,
        },
      },
    })
  }

  // Helper to create bullet point
  const createBullet = (text) => {
    return new Paragraph({
      children: [
        new TextRun({
          text: `• ${text}`,
          size: 20,
          font: font,
        }),
      ],
      spacing: { after: 40 },
      indent: { left: 200 },
    })
  }

  const sections = []

  // Header - Name
  sections.push(
    new Paragraph({
      children: [
        new TextRun({
          text: personalInfo.fullName || 'Your Name',
          bold: true,
          size: 48,
          font: font,
          color: primaryColor,
        }),
      ],
      spacing: { after: 100 },
    })
  )

  // Headline
  if (personalInfo.headline) {
    sections.push(
      new Paragraph({
        children: [
          new TextRun({
            text: personalInfo.headline,
            size: 24,
            font: font,
            color: '666666',
          }),
        ],
        spacing: { after: 100 },
      })
    )
  }

  // Contact Info
  const contactParts = []
  if (personalInfo.email) contactParts.push(personalInfo.email)
  if (personalInfo.phone) contactParts.push(personalInfo.phone)
  if (personalInfo.location) contactParts.push(personalInfo.location)
  if (personalInfo.linkedin) {
    contactParts.push(personalInfo.linkedin.replace(/https?:\/\/(www\.)?/i, ''))
  }
  if (personalInfo.portfolio) {
    contactParts.push(personalInfo.portfolio.replace(/https?:\/\/(www\.)?/i, ''))
  }

  if (contactParts.length > 0) {
    sections.push(
      new Paragraph({
        children: [
          new TextRun({
            text: contactParts.join(' | '),
            size: 18,
            font: font,
            color: '666666',
          }),
        ],
        spacing: { after: 200 },
      })
    )
  }

  // Summary
  if (summary) {
    sections.push(createSectionTitle('Summary'))
    sections.push(
      new Paragraph({
        children: [
          new TextRun({
            text: summary,
            size: 20,
            font: font,
          }),
        ],
        spacing: { after: 200 },
      })
    )
  }

  // Experience
  if (experience?.length > 0) {
    sections.push(createSectionTitle('Experience'))

    experience.forEach((exp) => {
      // Job title and dates
      sections.push(
        new Paragraph({
          children: [
            new TextRun({
              text: exp.title,
              bold: true,
              size: 22,
              font: font,
            }),
            new TextRun({
              text: '\t',
            }),
            new TextRun({
              text: `${exp.startDate} - ${exp.current ? 'Present' : exp.endDate}`,
              size: 18,
              font: font,
              color: '666666',
            }),
          ],
          tabStops: [
            {
              type: TabStopType.RIGHT,
              position: TabStopPosition.MAX,
            },
          ],
          spacing: { before: 150 },
        })
      )

      // Company
      sections.push(
        new Paragraph({
          children: [
            new TextRun({
              text: exp.company,
              size: 20,
              font: font,
              color: primaryColor,
            }),
            exp.location ? new TextRun({
              text: ` | ${exp.location}`,
              size: 18,
              font: font,
              color: '666666',
            }) : new TextRun({ text: '' }),
          ],
          spacing: { after: 80 },
        })
      )

      // Bullets
      if (exp.bullets?.length > 0) {
        exp.bullets.filter(b => b).forEach((bullet) => {
          sections.push(createBullet(bullet))
        })
      }
    })
  }

  // Education
  if (education?.length > 0) {
    sections.push(createSectionTitle('Education'))

    education.forEach((edu) => {
      // School and dates
      sections.push(
        new Paragraph({
          children: [
            new TextRun({
              text: edu.school,
              bold: true,
              size: 22,
              font: font,
            }),
            new TextRun({
              text: '\t',
            }),
            new TextRun({
              text: `${edu.startDate} - ${edu.endDate}`,
              size: 18,
              font: font,
              color: '666666',
            }),
          ],
          tabStops: [
            {
              type: TabStopType.RIGHT,
              position: TabStopPosition.MAX,
            },
          ],
          spacing: { before: 150 },
        })
      )

      // Degree
      sections.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `${edu.degree} in ${edu.field}`,
              size: 20,
              font: font,
            }),
          ],
        })
      )

      // GPA and honors
      if (edu.gpa || edu.honors) {
        const gpaText = []
        if (edu.gpa) gpaText.push(`GPA: ${edu.gpa}`)
        if (edu.honors) gpaText.push(edu.honors)

        sections.push(
          new Paragraph({
            children: [
              new TextRun({
                text: gpaText.join(' • '),
                size: 18,
                font: font,
                color: '666666',
              }),
            ],
            spacing: { after: 100 },
          })
        )
      }
    })
  }

  // Skills
  if (allSkills.length > 0) {
    sections.push(createSectionTitle('Skills'))

    if (skills.technical?.length > 0) {
      sections.push(
        new Paragraph({
          children: [
            new TextRun({
              text: 'Technical: ',
              bold: true,
              size: 20,
              font: font,
            }),
            new TextRun({
              text: skills.technical.join(', '),
              size: 20,
              font: font,
            }),
          ],
          spacing: { after: 60 },
        })
      )
    }

    if (skills.tools?.length > 0) {
      sections.push(
        new Paragraph({
          children: [
            new TextRun({
              text: 'Tools: ',
              bold: true,
              size: 20,
              font: font,
            }),
            new TextRun({
              text: skills.tools.join(', '),
              size: 20,
              font: font,
            }),
          ],
          spacing: { after: 60 },
        })
      )
    }

    if (skills.soft?.length > 0) {
      sections.push(
        new Paragraph({
          children: [
            new TextRun({
              text: 'Soft Skills: ',
              bold: true,
              size: 20,
              font: font,
            }),
            new TextRun({
              text: skills.soft.join(', '),
              size: 20,
              font: font,
            }),
          ],
          spacing: { after: 60 },
        })
      )
    }

    if (skills.languages?.length > 0) {
      sections.push(
        new Paragraph({
          children: [
            new TextRun({
              text: 'Languages: ',
              bold: true,
              size: 20,
              font: font,
            }),
            new TextRun({
              text: skills.languages.join(', '),
              size: 20,
              font: font,
            }),
          ],
          spacing: { after: 100 },
        })
      )
    }
  }

  // Projects
  if (projects?.length > 0) {
    sections.push(createSectionTitle('Projects'))

    projects.forEach((proj) => {
      // Project name
      const nameChildren = [
        new TextRun({
          text: proj.name,
          bold: true,
          size: 22,
          font: font,
        }),
      ]

      if (proj.link) {
        nameChildren.push(
          new TextRun({
            text: ` [${proj.link.replace(/https?:\/\/(www\.)?/i, '').split('/')[0]}]`,
            size: 18,
            font: font,
            color: primaryColor,
          })
        )
      }

      sections.push(
        new Paragraph({
          children: nameChildren,
          spacing: { before: 150 },
        })
      )

      // Technologies
      if (proj.technologies?.length > 0) {
        sections.push(
          new Paragraph({
            children: [
              new TextRun({
                text: proj.technologies.join(' • '),
                size: 18,
                font: font,
                color: '666666',
              }),
            ],
            spacing: { after: 60 },
          })
        )
      }

      // Description or bullets
      if (proj.bullets?.length > 0) {
        proj.bullets.filter(b => b).forEach((bullet) => {
          sections.push(createBullet(bullet))
        })
      } else if (proj.description) {
        sections.push(
          new Paragraph({
            children: [
              new TextRun({
                text: proj.description,
                size: 20,
                font: font,
              }),
            ],
            spacing: { after: 100 },
          })
        )
      }
    })
  }

  // Certifications
  if (certifications?.length > 0) {
    sections.push(createSectionTitle('Certifications'))

    certifications.forEach((cert) => {
      sections.push(
        new Paragraph({
          children: [
            new TextRun({
              text: cert.name,
              bold: true,
              size: 20,
              font: font,
            }),
            cert.date ? new TextRun({
              text: '\t',
            }) : new TextRun({ text: '' }),
            cert.date ? new TextRun({
              text: cert.date,
              size: 18,
              font: font,
              color: '666666',
            }) : new TextRun({ text: '' }),
          ],
          tabStops: [
            {
              type: TabStopType.RIGHT,
              position: TabStopPosition.MAX,
            },
          ],
          spacing: { before: 100 },
        })
      )

      sections.push(
        new Paragraph({
          children: [
            new TextRun({
              text: cert.issuer,
              size: 18,
              font: font,
              color: '666666',
            }),
          ],
          spacing: { after: 60 },
        })
      )
    })
  }

  // Create document
  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720, // 0.5 inch
              right: 720,
              bottom: 720,
              left: 720,
            },
          },
        },
        children: sections,
      },
    ],
  })

  return doc
}

// Export function
export const downloadResumeDocx = async (resumeData, layout = 'two-column') => {
  const doc = createResumeDocx(resumeData, layout)
  const blob = await Packer.toBlob(doc)
  const fileName = resumeData.personalInfo?.fullName
    ? `${resumeData.personalInfo.fullName.replace(/\s+/g, '_')}_Resume.docx`
    : 'Resume.docx'
  saveAs(blob, fileName)
}

export default createResumeDocx
