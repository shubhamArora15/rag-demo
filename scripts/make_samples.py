"""Generates the two fictional sample PDFs in public/samples (run: python3 scripts/make_samples.py)."""
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak

ss = getSampleStyleSheet()

def build(path, title, sections):
    doc = SimpleDocTemplate(path, pagesize=A4, title=title)
    story = [Paragraph(title, ss["Title"]), Paragraph("Sample document created for a demo. All names are fictional.", ss["Italic"]), Spacer(1, 12)]
    for i, (head, paras) in enumerate(sections):
        if i and i % 2 == 0:
            story.append(PageBreak())
        story.append(Paragraph(head, ss["Heading2"]))
        for p in paras:
            story += [Paragraph(p, ss["BodyText"]), Spacer(1, 6)]
    doc.build(story)

build("public/samples/cloud-service-agreement.pdf", "Nimbus Cloud Service Agreement", [
    ("1. Services", ["Nimbus Cloud Ltd. (\"Nimbus\") provides hosted compute, storage and managed database services to the Customer under the plan selected at sign-up. Plans are Starter, Business and Enterprise.",
                     "The Customer may upgrade at any time. Downgrades take effect at the start of the next billing cycle."]),
    ("2. Fees and Payment", ["Fees are billed monthly in advance. Invoices are due within 30 days of the invoice date.",
                             "Late payments accrue interest of 1.5% per month. Nimbus may suspend services if an invoice is more than 45 days overdue, after giving 10 days' written notice."]),
    ("3. Service Level Agreement", ["Nimbus commits to 99.9% monthly uptime for Business plans and 99.95% for Enterprise plans. Starter plans have no uptime commitment.",
                                    "If monthly uptime falls below the commitment, the Customer receives a service credit of 10% of that month's fee for each full 0.1% below the target, up to a maximum of 50% of the monthly fee.",
                                    "Credits must be requested within 30 days of the end of the affected month by emailing support. Scheduled maintenance announced 72 hours in advance does not count as downtime."]),
    ("4. Data Protection", ["Customer data is stored in the region chosen by the Customer and is encrypted at rest with AES-256 and in transit with TLS 1.2 or higher.",
                            "Nimbus will notify the Customer of any personal data breach within 48 hours of becoming aware of it."]),
    ("5. Term and Termination", ["The agreement runs month to month. Either party may terminate with 30 days' written notice.",
                                 "After termination, the Customer has 30 days to export its data. Nimbus then deletes all Customer data within a further 30 days."]),
    ("6. Liability", ["Each party's total liability is limited to the fees paid by the Customer in the 12 months before the claim.",
                      "Neither party is liable for indirect or consequential losses, including lost profits."]),
])

build("public/samples/employee-handbook.pdf", "Brightpath Software Employee Handbook", [
    ("1. Working Hours", ["Standard working hours are 40 per week, Monday to Friday. Core collaboration hours are 11:00 to 16:00 local time.",
                          "Employees may work remotely up to three days per week with their manager's approval."]),
    ("2. Paid Leave", ["Full-time employees receive 24 days of paid leave per calendar year, plus public holidays.",
                       "Up to 5 unused days can be carried over to the next year and must be used by 31 March.",
                       "Leave requests of more than 3 consecutive days must be submitted at least two weeks in advance."]),
    ("3. Sick Leave", ["Employees receive 10 days of paid sick leave per year. A medical certificate is required for absences longer than 2 consecutive days."]),
    ("4. Parental Leave", ["Birth parents receive 26 weeks of fully paid parental leave. Other parents receive 8 weeks of fully paid leave, which can be taken within the first year."]),
    ("5. Learning Budget", ["Each employee has an annual learning budget of USD 1,000 for courses, books and conferences. Unused budget does not carry over.",
                            "Certifications related to the employee's role are reimbursed after successful completion."]),
    ("6. Equipment and Security", ["Employees receive a laptop and a one-time home office allowance of USD 500.",
                                   "Company devices must use full-disk encryption and a password manager. Lost devices must be reported to IT within 24 hours."]),
])
print("done")
