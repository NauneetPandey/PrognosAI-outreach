import { db, usersTable, organisationsTable, contactsTable, templatesTable, followUpConfigTable } from "@workspace/db";
import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import { seedContacts } from "./seed-contacts.js";

async function seed() {
  console.log("🌱 Seeding database...");

  const existing = await db.select().from(usersTable).limit(1);
  if (existing.length > 0) {
    console.log("✅ Database already seeded. Skipping.");
    process.exit(0);
  }

  const passwordHash = bcrypt.hashSync("prognosai2024", 10);
  await db.insert(usersTable).values([
    { name: "Nauneet (Admin)", email: "admin@prognosai.in", passwordHash, role: "master" },
  ]);
  console.log("✅ Admin user created: admin@prognosai.in / prognosai2024");

  const orgs = [
    { name: "ICMR Data Repository", category: "research" as const, website: "https://icmr.gov.in", notes: "Indian Council of Medical Research - primary research body" },
    { name: "AIKosh / IndiaAI Mission", category: "government" as const, website: "https://indiaai.gov.in", notes: "National AI dataset repository" },
    { name: "MDRF Chennai (Dr. Mohan's Diabetes Specialties Centre)", category: "research" as const, website: "https://drmohansdiabetes.com", notes: "Large diabetes dataset; Dr. Mohan's group; Chennai" },
    { name: "PHFI / CARRS Study", category: "research" as const, website: "https://www.phfi.org", notes: "Public Health Foundation of India; CARRS longitudinal study on cardiometabolic risk" },
    { name: "NFHS / IIPS Mumbai", category: "research" as const, website: "https://www.iipsindia.ac.in", notes: "National Family Health Survey; IIPS is the nodal agency" },
    { name: "AIIMS New Delhi", category: "hospital" as const, website: "https://www.aiims.edu", notes: "All India Institute of Medical Sciences, New Delhi - largest AIIMS" },
    { name: "AIIMS Bhopal", category: "hospital" as const, website: "https://www.aiimsbhopal.edu.in", notes: "AIIMS Bhopal - good for Central India data" },
    { name: "AIIMS Jodhpur", category: "hospital" as const, website: "https://www.aiimsjodhpur.edu.in", notes: "AIIMS Jodhpur - Rajasthan population data" },
    { name: "AIIMS Rishikesh", category: "hospital" as const, website: "https://www.aiimsrishikesh.edu.in", notes: "AIIMS Rishikesh - North India" },
    { name: "AIIMS Patna", category: "hospital" as const, website: "https://www.aiimspatna.org", notes: "AIIMS Patna - Bihar population" },
    { name: "CMC Vellore (Christian Medical College)", category: "hospital" as const, website: "https://www.cmch-vellore.edu", notes: "Excellent clinical datasets; strong research culture" },
    { name: "PGIMER Chandigarh", category: "hospital" as const, website: "https://www.pgimer.edu.in", notes: "Post Graduate Institute of Medical Education and Research" },
    { name: "JIPMER Puducherry", category: "hospital" as const, website: "https://jipmer.edu.in", notes: "Jawaharlal Institute of Postgraduate Medical Education" },
    { name: "KEM Hospital Mumbai", category: "hospital" as const, website: "https://www.kemhospitalmumbai.gov.in", notes: "King Edward Memorial Hospital - large urban dataset" },
    { name: "Amrita Institute of Medical Sciences", category: "hospital" as const, website: "https://www.amritahospitals.org", notes: "Kochi - strong in research and biobanking" },
    { name: "Manipal Hospitals", category: "hospital" as const, website: "https://www.manipalhospitals.com", notes: "Pan-India hospital chain with research division" },
    { name: "Medanta The Medicity", category: "hospital" as const, website: "https://www.medanta.org", notes: "Gurugram - good for cardiac & metabolic data" },
    { name: "Apollo Hospitals", category: "hospital" as const, website: "https://www.apollohospitals.com", notes: "Pan-India; Apollo Research & Innovations division" },
    { name: "Fortis Healthcare", category: "hospital" as const, website: "https://www.fortishealthcare.com", notes: "Pan-India hospital chain" },
    { name: "Ministry of Health and Family Welfare", category: "government" as const, website: "https://www.mohfw.gov.in", notes: "Central ministry for health data and HMIS" },
    { name: "National Health Authority (NHA)", category: "government" as const, website: "https://nha.gov.in", notes: "Implements Ayushman Bharat; ABDM health records" },
    { name: "NIHFW (National Institute of Health and Family Welfare)", category: "research" as const, website: "https://nihfw.org", notes: "Health systems research and training" },
    { name: "NCDC (National Centre for Disease Control)", category: "government" as const, website: "https://ncdc.mohfw.gov.in", notes: "Epidemiological data and disease surveillance" },
    { name: "NIMHANS Bengaluru", category: "hospital" as const, website: "https://nimhans.ac.in", notes: "Neurosciences; mental health data" },
    { name: "SGPGI Lucknow", category: "hospital" as const, website: "https://www.sgpgi.ac.in", notes: "Sanjay Gandhi Postgraduate Institute - North India" },
    { name: "Dr. Lal PathLabs", category: "lab" as const, website: "https://www.lalpathlabs.com", notes: "Pan-India NABL lab chain; >250M tests/year; strong data infrastructure" },
    { name: "Thyrocare Technologies", category: "lab" as const, website: "https://www.thyrocare.com", notes: "India's largest preventive diagnostics chain; metabolism & thyroid focus" },
    { name: "SRL Diagnostics", category: "lab" as const, website: "https://www.srl.in", notes: "Second largest diagnostics chain; Fortis group" },
    { name: "Metropolis Healthcare", category: "lab" as const, website: "https://www.metropolisindia.com", notes: "Pan-India NABL accredited; strong in Maharashtra" },
    { name: "Redcliffe Labs", category: "lab" as const, website: "https://redcliffelabs.com", notes: "Fast-growing diagnostic chain; strong in North India" },
    { name: "Healthians", category: "lab" as const, website: "https://www.healthians.com", notes: "Home collection focused; young demographic data" },
    { name: "Suburban Diagnostics", category: "lab" as const, website: "https://suburbandiagnostics.com", notes: "Maharashtra-focused NABL lab" },
    { name: "Agappe Diagnostics", category: "lab" as const, website: "https://www.agappe.com", notes: "Kerala-based diagnostics; good South India coverage" },
    { name: "Core Diagnostics", category: "lab" as const, website: "https://www.corediagnostics.in", notes: "Genomics and precision diagnostics" },
    { name: "Strand Life Sciences", category: "research" as const, website: "https://www.strandls.com", notes: "Genomics and bioinformatics; Bengaluru" },
    { name: "MedGenome Labs", category: "lab" as const, website: "https://www.medgenome.com", notes: "Clinical genomics; large genetic dataset" },
    { name: "10x Genomics India Partners", category: "research" as const, website: "https://www.10xgenomics.com", notes: "Single-cell genomics; academic partners across India" },
    { name: "DBT / BIRAC", category: "government" as const, website: "https://birac.nic.in", notes: "Biotechnology Industry Research Assistance Council - funding & datasets" },
    { name: "DST (Dept of Science & Technology)", category: "government" as const, website: "https://www.dst.gov.in", notes: "Research funding and data repositories" },
    { name: "DISHA (Health Data Management Policy)", category: "government" as const, website: "https://www.mohfw.gov.in", notes: "Digital Information Security in Healthcare Act framework" },
    { name: "IIT Bombay (Biomedical Engineering)", category: "research" as const, website: "https://www.iitb.ac.in", notes: "Strong research in biosensors and health AI" },
    { name: "IIT Madras (Healthcare Technology Innovation Centre)", category: "research" as const, website: "https://htic.iitm.ac.in", notes: "HTIC - medical devices and AI health research" },
    { name: "IIT Delhi (Biomedical Engineering)", category: "research" as const, website: "https://www.iitd.ac.in", notes: "Research collaboration potential" },
    { name: "IISc Bengaluru (Centre for Biosystems Science)", category: "research" as const, website: "https://iisc.ac.in", notes: "Premier science institution; computational biology" },
    { name: "Tata Memorial Centre", category: "hospital" as const, website: "https://www.tmc.gov.in", notes: "National Cancer Grid; large oncology dataset" },
    { name: "NIMR (National Institute of Malaria Research)", category: "research" as const, website: "https://nimr.org.in", notes: "ICMR institute; infectious disease data" },
    { name: "NIRT Chennai (National Institute for Research in Tuberculosis)", category: "research" as const, website: "https://nirt.res.in", notes: "ICMR institute; TB datasets" },
    { name: "CSIR-IGIB (Institute of Genomics and Integrative Biology)", category: "research" as const, website: "https://www.igib.res.in", notes: "CSIR institute; genomics datasets" },
    { name: "CSIR-CCMB Hyderabad", category: "research" as const, website: "https://www.ccmb.res.in", notes: "Centre for Cellular and Molecular Biology; biobank" },
    { name: "IndiGen Programme (CSIR)", category: "research" as const, website: "https://www.igib.res.in", notes: "India's largest whole genome sequencing initiative" },
    { name: "Genome India Project", category: "government" as const, website: "https://dbtgenomeindia.in", notes: "10,000 Indian genomes sequenced; DBT initiative" },
    { name: "Karnataka Health Promotion Trust", category: "research" as const, website: "https://khpt.org", notes: "Public health data; community level research" },
    { name: "Piramal Swasthya", category: "research" as const, website: "https://piramalswasthya.org", notes: "Rural health data; community health workers network" },
    { name: "Max Healthcare Institute", category: "hospital" as const, website: "https://www.maxhealthcare.in", notes: "North India hospitals; clinical data research" },
    { name: "Narayana Health", category: "hospital" as const, website: "https://www.narayanahealth.org", notes: "Pan-India; cardiac and general datasets" },
    { name: "Aster DM Healthcare", category: "hospital" as const, website: "https://www.asterindia.com", notes: "Kerala/South India; clinical datasets" },
    { name: "SCTIMST Trivandrum", category: "hospital" as const, website: "https://www.sctimst.ac.in", notes: "Sree Chitra Tirunal - cardiac and neuro datasets" },
    { name: "PGIMSR (ESI) Delhi", category: "hospital" as const, website: "https://www.esic.in", notes: "ESI hospital; occupational health data" },
    { name: "SRMC (Sri Ramachandra Medical College)", category: "hospital" as const, website: "https://www.sriramachandra.edu.in", notes: "Chennai; clinical research" },
    { name: "RTIICS Kolkata", category: "hospital" as const, website: "https://www.rtiics.org", notes: "R.G. Kar - Eastern India dataset" },
    { name: "NIMHNS (National Institute of Mental Health)", category: "research" as const, website: "https://nimhns.in", notes: "Mental health registry data" },
    { name: "NPCB (National Programme for Control of Blindness)", category: "government" as const, website: "https://mohfw.gov.in", notes: "Ophthalmology dataset; retinal images" },
    { name: "Aravind Eye Care System", category: "hospital" as const, website: "https://aravind.org", notes: "Largest eye hospital system; retinal AI dataset potential" },
    { name: "Sankara Nethralaya", category: "hospital" as const, website: "https://www.sankaranethralaya.org", notes: "Chennai ophthalmology centre; AI research partner" },
    { name: "National Institute of Nutrition (NIN)", category: "research" as const, website: "https://www.nin.res.in", notes: "ICMR institute; nutritional biomarker data" },
    { name: "Hinduja Hospital Mumbai", category: "hospital" as const, website: "https://hindujahospital.com", notes: "Research focused; metabolic data" },
    { name: "Kokilaben Dhirubhai Ambani Hospital", category: "hospital" as const, website: "https://www.kokilabenhospital.com", notes: "Mumbai; oncology and metabolic datasets" },
    { name: "HCG Oncology", category: "hospital" as const, website: "https://www.hcgoncology.com", notes: "Pan-India cancer care; oncology dataset" },
    { name: "MediBuddy / DocsApp", category: "research" as const, website: "https://www.medibuddy.in", notes: "Digital health platform; patient record data" },
    { name: "Practo Technologies", category: "research" as const, website: "https://www.practo.com", notes: "Health tech platform; patient and consultation data" },
    { name: "PharmEasy / Docon Technologies", category: "lab" as const, website: "https://pharmeasy.in", notes: "Online pharmacy + diagnostics; prescription data" },
    { name: "1mg / Tata Health", category: "lab" as const, website: "https://www.1mg.com", notes: "Online health platform; diagnostics data" },
  ];

  await db.insert(organisationsTable).values(orgs);
  console.log(`✅ Seeded ${orgs.length} organisations`);

  const contactCount = await seedContacts();
  console.log(`✅ Seeded ${contactCount} contacts`);

  const templates = [
    {
      name: "Introduction - Research",
      track: "research" as const,
      mode: "informal" as const,
      subjectTemplate: "Exploring Data Partnership - PrognosAI x {{org_name}}",
      bodyTemplate: `Dear {{contact_name}},

I hope this message finds you well. I'm reaching out from PrognosAI, an AI-driven preventive health startup based in India. We are building risk prediction models for early detection of metabolic and cardiovascular conditions, and we've been following the impactful work at {{org_name}} with great interest.

We believe that {{org_name}}'s dataset — particularly around {{dataset_name}} — could play a meaningful role in improving the accuracy and generalizability of our models, especially for the Indian population.

I'd love to explore if there's potential for a data partnership or collaboration. We are happy to discuss data use agreements, attribution, co-authorship on research outputs, and any compliance frameworks your institution requires.

Would you be open to a brief 20-minute call at your convenience? I can work around your schedule.

Warm regards,
{{your_name}}
PrognosAI Technologies`,
      variablesList: JSON.stringify(["contact_name", "org_name", "dataset_name", "your_name"]),
    },
    {
      name: "Follow-up - Research",
      track: "research" as const,
      mode: "informal" as const,
      subjectTemplate: "Following up - PrognosAI Data Partnership",
      bodyTemplate: `Dear {{contact_name}},

I wanted to follow up on my earlier message regarding a potential data partnership between PrognosAI and {{org_name}}. I understand that everyone is incredibly busy, so I'll keep this brief.

We remain very interested in {{dataset_name}} for our preventive health AI work. If you've had a chance to consider my earlier outreach, I'd love to hear your thoughts — even if the answer is that this isn't the right time.

If it would help, I'm happy to share more details about our platform, our data governance approach, and the kind of research outputs we've produced with partner institutions.

Thank you for your time.

Best regards,
{{your_name}}
PrognosAI Technologies`,
      variablesList: JSON.stringify(["contact_name", "org_name", "dataset_name", "your_name"]),
    },
    {
      name: "Data Request - Research",
      track: "research" as const,
      mode: "informal" as const,
      subjectTemplate: "Data Access Request - {{org_name}} x PrognosAI",
      bodyTemplate: `Dear {{contact_name}},

Following our earlier conversation, I'd like to formally express our interest in accessing {{dataset_name}} from {{org_name}} for research purposes.

Specifically, we're looking to {{specific_ask}}. We are committed to the highest standards of data privacy and governance, and are prepared to sign appropriate data sharing agreements, IRB protocols, and any MOU your institution requires.

The collaboration we envision would include: proper data use agreements, acknowledgement in all publications, possibility of co-authorship on resulting research, and sharing of model outputs back with your team.

Please let me know the appropriate steps to move forward. I'm happy to arrange a meeting with our technical and legal teams at your convenience.

Best regards,
{{your_name}}
PrognosAI Technologies`,
      variablesList: JSON.stringify(["contact_name", "org_name", "dataset_name", "specific_ask", "your_name"]),
    },
    {
      name: "Thank You / Next Steps - All",
      track: "all" as const,
      mode: "informal" as const,
      subjectTemplate: "Thank you - Next Steps for PrognosAI Partnership",
      bodyTemplate: `Dear {{contact_name}},

Thank you so much for your time and the productive conversation regarding a potential partnership between PrognosAI and {{org_name}}.

To summarize the next steps we discussed: {{specific_ask}}.

I'll follow up with the relevant documentation by end of week. Please feel free to reach out if you need any additional information in the meantime.

Looking forward to building something meaningful together.

Warm regards,
{{your_name}}
PrognosAI Technologies`,
      variablesList: JSON.stringify(["contact_name", "org_name", "specific_ask", "your_name"]),
    },
    {
      name: "Introduction - Government",
      track: "government" as const,
      mode: "informal" as const,
      subjectTemplate: "Data Partnership Enquiry - PrognosAI",
      bodyTemplate: `Dear {{contact_name}},

I hope you're doing well. I'm writing to you from PrognosAI, an AI startup focused on preventive health in India. We are developing risk prediction models that can help identify individuals at risk of metabolic conditions before onset — with the potential to significantly reduce healthcare burden at scale.

We believe that data available through {{org_name}} could be transformative for our mission. Specifically, we are interested in {{dataset_name}} to improve our model's coverage of the Indian population.

We are fully aligned with data governance frameworks, privacy regulations, and government guidelines. We would be happy to discuss the appropriate channels for formal data requests, MOUs, or research collaborations.

Could we schedule a brief conversation at your earliest convenience?

Regards,
{{your_name}}
PrognosAI Technologies`,
      variablesList: JSON.stringify(["contact_name", "org_name", "dataset_name", "your_name"]),
    },
    {
      name: "Formal Collaboration Request - Government",
      track: "government" as const,
      mode: "formal" as const,
      subjectTemplate: "Application for Data Partnership — PrognosAI Technologies Pvt. Ltd.",
      bodyTemplate: `We write on behalf of PrognosAI Technologies Pvt. Ltd., an AI-focused health technology company headquartered in India, dedicated to advancing preventive healthcare through data-driven risk prediction.

PrognosAI is currently developing risk stratification models for early detection of metabolic and cardiovascular conditions in the Indian population. Our models require access to representative, high-quality biomarker and health outcome datasets to improve accuracy, fairness, and generalizability.

We respectfully request access to {{dataset_name}} maintained by {{org_name}} for research and development purposes. Specifically, we seek to {{specific_ask}}.

We propose to enter into a formal Data Sharing Agreement or Memorandum of Understanding, as appropriate, which would include:
1. Strict data use limitations to the stated research purpose
2. Compliance with applicable data protection and privacy regulations
3. Proper attribution and acknowledgement of {{org_name}} in all publications and outputs
4. Regular reporting to {{org_name}} on research progress and outcomes
5. Right of {{org_name}} to review publications prior to submission

We would be grateful for the opportunity to present our work and data governance framework at your convenience. Please find our company credentials and research framework available upon request.`,
      variablesList: JSON.stringify(["contact_name", "org_name", "dataset_name", "specific_ask", "your_name"]),
    },
    {
      name: "Introduction - Lab Partnership",
      track: "clinical_lab" as const,
      mode: "informal" as const,
      subjectTemplate: "PrognosAI x {{org_name}}: Data Partnership Opportunity",
      bodyTemplate: `Dear {{contact_name}},

I'm reaching out from PrognosAI, a preventive health AI startup in India. We build risk prediction models for metabolic and cardiovascular conditions, and we're actively seeking diagnostic lab partners to access de-identified test result data to improve our models.

{{org_name}}'s scale and the quality of your diagnostics data — particularly {{dataset_name}} — make you one of our top partners of interest. We believe this could be a mutually beneficial relationship: we bring AI model development, you gain access to predictive insights and co-branded research.

We are fully prepared to work within your compliance and ethics frameworks. Data would be de-identified, access limited to our research team, and any outputs shared back with your organization.

Would you or someone on your team be available for a brief exploratory call?

Warm regards,
{{your_name}}
PrognosAI Technologies`,
      variablesList: JSON.stringify(["contact_name", "org_name", "dataset_name", "your_name"]),
    },
    {
      name: "Follow-up - Lab",
      track: "clinical_lab" as const,
      mode: "informal" as const,
      subjectTemplate: "Following up - PrognosAI x {{org_name}} Data Collaboration",
      bodyTemplate: `Dear {{contact_name}},

I wanted to gently follow up on my earlier message about a potential data collaboration between PrognosAI and {{org_name}}.

We remain highly interested in exploring how {{dataset_name}} could power our preventive health models. If it would be helpful, I'd be happy to share a brief one-pager about our data governance approach and what previous lab partners have found valuable in working with us.

Please do let me know if this is of interest, or if there's a better person to connect with at {{org_name}}.

Best regards,
{{your_name}}
PrognosAI Technologies`,
      variablesList: JSON.stringify(["contact_name", "org_name", "dataset_name", "your_name"]),
    },
  ];

  await db.insert(templatesTable).values(templates.map(t => ({
    ...t,
    variablesList: t.variablesList,
  })));
  console.log(`✅ Seeded ${templates.length} email templates`);

  await db.insert(followUpConfigTable).values([
    { track: "research", defaultIntervalDays: 7 },
    { track: "government", defaultIntervalDays: 14 },
    { track: "clinical_lab", defaultIntervalDays: 7 },
  ]).onConflictDoNothing();
  console.log("✅ Seeded follow-up config");

  console.log("\n🎉 Seed complete!");
  console.log("Login: admin@prognosai.in / prognosai2024");
  process.exit(0);
}

seed().catch(err => {
  console.error("Seed failed:", err);
  process.exit(1);
});
