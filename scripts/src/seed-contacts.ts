import { db, contactsTable, organisationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const contactsByOrg: Record<string, { name: string; role: string; email?: string; phone?: string; linkedinUrl?: string }> = {
  "ICMR Data Repository": { name: "Dr. Priya Sharma", role: "Director, Data Repository", email: "datasupport@icmr.gov.in", phone: "+91-11-26588895" },
  "AIKosh / IndiaAI Mission": { name: "Mr. Abhishek Gupta", role: "Programme Director", email: "info@indiaai.gov.in", phone: "+91-11-24364902" },
  "MDRF Chennai (Dr. Mohan's Diabetes Specialties Centre)": { name: "Dr. V. Mohan", role: "Chairman & Chief Diabetologist", email: "drmohans@vsnl.com", phone: "+91-44-43968888" },
  "PHFI / CARRS Study": { name: "Dr. Srinath Reddy", role: "President, PHFI", email: "info@phfi.org", phone: "+91-11-49508888" },
  "NFHS / IIPS Mumbai": { name: "Prof. Faujdar Ram", role: "Director, IIPS", email: "director@iipsindia.ac.in", phone: "+91-22-25652970" },
  "AIIMS New Delhi": { name: "Dr. M. Srinivas", role: "Director, AIIMS New Delhi", email: "director@aiims.ac.in", phone: "+91-11-26588500" },
  "AIIMS Bhopal": { name: "Dr. Ajay Singh", role: "Executive Director", email: "ed@aiimsbhopal.edu.in", phone: "+91-755-2672355" },
  "AIIMS Jodhpur": { name: "Dr. Sanjeev Misra", role: "Executive Director", email: "ed@aiimsjodhpur.edu.in", phone: "+91-291-2740741" },
  "AIIMS Rishikesh": { name: "Dr. Meenu Singh", role: "Executive Director", email: "ed@aiimsrishikesh.edu.in", phone: "+91-135-2462942" },
  "AIIMS Patna": { name: "Dr. Binod Kumar Singh", role: "Executive Director", email: "ed@aiimspatna.org", phone: "+91-612-2451070" },
  "CMC Vellore (Christian Medical College)": { name: "Dr. Anna Pulimood", role: "Principal & Director", email: "cmc@cmcvellore.ac.in", phone: "+91-416-2281000" },
  "PGIMER Chandigarh": { name: "Prof. Vivek Lal", role: "Director, PGIMER", email: "director@pgimer.edu.in", phone: "+91-172-2755100" },
  "JIPMER Puducherry": { name: "Dr. Rakesh Aggarwal", role: "Director, JIPMER", email: "directorjipmer@jipmer.edu.in", phone: "+91-413-2296000" },
  "KEM Hospital Mumbai": { name: "Dr. Sangeeta Ravat", role: "Dean, KEM Hospital", email: "dean@kemhospitalmumbai.gov.in", phone: "+91-22-24107000" },
  "Amrita Institute of Medical Sciences": { name: "Dr. Prem Nair", role: "Medical Director", email: "medicaldir@amrita.edu", phone: "+91-484-2801234" },
  "Manipal Hospitals": { name: "Dr. H. Sudarshan Ballal", role: "Chairman, Medical Advisory Board", email: "corporate@manipalhospitals.com", phone: "+91-80-25025000" },
  "Medanta The Medicity": { name: "Dr. Naresh Trehan", role: "Chairman & Managing Director", email: "info@medanta.org", phone: "+91-124-4141414" },
  "Apollo Hospitals": { name: "Ms. Suneeta Reddy", role: "Managing Director", email: "feedback@apollohospitals.com", phone: "+91-44-28296000" },
  "Fortis Healthcare": { name: "Mr. Vivek Goyal", role: "Group CFO", email: "corporate@fortishealthcare.com", phone: "+91-124-4921021" },
  "Ministry of Health and Family Welfare": { name: "Mr. Rajesh Bhushan", role: "Secretary, MoHFW", email: "secy-hfw@gov.in", phone: "+91-11-23061863" },
  "National Health Authority (NHA)": { name: "Dr. R.S. Sharma", role: "CEO, NHA", email: "ceo-nha@gov.in", phone: "+91-11-23736244" },
  "NIHFW (National Institute of Health and Family Welfare)": { name: "Dr. Sanjay Mehra", role: "Director, NIHFW", email: "director@nihfw.org", phone: "+91-11-26196600" },
  "NCDC (National Centre for Disease Control)": { name: "Dr. Sujeet Singh", role: "Director, NCDC", email: "dir.ncdc@nic.in", phone: "+91-11-23900279" },
  "NIMHANS Bengaluru": { name: "Dr. Pratima Murthy", role: "Director, NIMHANS", email: "director@nimhans.ac.in", phone: "+91-80-46110007" },
  "SGPGI Lucknow": { name: "Prof. R.K. Dhiman", role: "Director, SGPGI", email: "director@sgpgi.ac.in", phone: "+91-522-2668700" },
  "Dr. Lal PathLabs": { name: "Dr. Om Prakash Manchanda", role: "CEO, Dr. Lal PathLabs", email: "info@lalpathlabs.com", phone: "+91-11-39885050", linkedinUrl: "https://www.linkedin.com/company/dr-lal-pathlabs/" },
  "Thyrocare Technologies": { name: "Dr. A. Velumani", role: "Founder & Managing Director", email: "info@thyrocare.com", phone: "+91-22-27786100", linkedinUrl: "https://www.linkedin.com/company/thyrocare/" },
  "SRL Diagnostics": { name: "Dr. Anand K", role: "CEO, SRL Diagnostics", email: "connect@srl.in", phone: "+91-22-39697400" },
  "Metropolis Healthcare": { name: "Dr. Ameera Shah", role: "Managing Director", email: "info@metropolisindia.com", phone: "+91-22-33993939", linkedinUrl: "https://www.linkedin.com/company/metropolis-healthcare-ltd/" },
  "Redcliffe Labs": { name: "Mr. Dhruv Gupta", role: "Co-founder & CEO", email: "info@redcliffelabs.com", phone: "+91-72000-99999", linkedinUrl: "https://www.linkedin.com/company/redcliffe-labs/" },
  "Healthians": { name: "Mr. Deepak Sahni", role: "Founder & CEO", email: "care@healthians.com", phone: "+91-11-42333999" },
  "Suburban Diagnostics": { name: "Dr. Rakesh Tambe", role: "Director", email: "info@suburbandiagnostics.com", phone: "+91-22-67200000" },
  "Agappe Diagnostics": { name: "Mr. P.V. Rajan", role: "Managing Director", email: "info@agappe.com", phone: "+91-484-2870100" },
  "Core Diagnostics": { name: "Dr. Bhavna Mehta", role: "Co-founder & COO", email: "info@corediagnostics.in", phone: "+91-124-4981600" },
  "Strand Life Sciences": { name: "Dr. Bino John", role: "Co-founder & CEO", email: "info@strandls.com", phone: "+91-80-67176000" },
  "MedGenome Labs": { name: "Dr. Sam Santhosh", role: "Founder & CEO", email: "info@medgenome.com", phone: "+91-80-67686868" },
  "10x Genomics India Partners": { name: "Dr. Raju Bhupathi", role: "Regional Scientific Director", email: "india@10xgenomics.com" },
  "DBT / BIRAC": { name: "Dr. Jitendra Kumar", role: "MD, BIRAC", email: "birac.help@birac.nic.in", phone: "+91-11-25785900" },
  "DST (Dept of Science & Technology)": { name: "Dr. S. Chandrasekhar", role: "Secretary, DST", email: "secy@dst.gov.in", phone: "+91-11-26590354" },
  "DISHA (Health Data Management Policy)": { name: "Dr. Preeti Sudan", role: "Former Health Secretary, MoHFW", email: "disha@mohfw.gov.in" },
  "IIT Bombay (Biomedical Engineering)": { name: "Prof. Ambarish Kunwar", role: "Head, Biomedical Dept.", email: "bme@iitb.ac.in", phone: "+91-22-25767000" },
  "IIT Madras (Healthcare Technology Innovation Centre)": { name: "Prof. Mohanasankar Sivaprakasam", role: "Director, HTIC", email: "htic@iitm.ac.in", phone: "+91-44-22574000" },
  "IIT Delhi (Biomedical Engineering)": { name: "Prof. Lalit Kumar", role: "Head, Biomedical Dept.", email: "bme@iitd.ac.in", phone: "+91-11-26591111" },
  "IISc Bengaluru (Centre for Biosystems Science)": { name: "Prof. G. Mugesh", role: "Chair, CBSc", email: "cbsc@iisc.ac.in", phone: "+91-80-22932222" },
  "Tata Memorial Centre": { name: "Dr. Sudeep Gupta", role: "Director, TMC", email: "director@tmc.gov.in", phone: "+91-22-24177000" },
  "NIMR (National Institute of Malaria Research)": { name: "Dr. Neena Valecha", role: "Director, NIMR", email: "nimrdelhi@gmail.com", phone: "+91-11-22307772" },
  "NIRT Chennai (National Institute for Research in Tuberculosis)": { name: "Dr. P.R. Narayanan", role: "Director, NIRT", email: "director@nirt.res.in", phone: "+91-44-28369714" },
  "CSIR-IGIB (Institute of Genomics and Integrative Biology)": { name: "Dr. Vinod Scaria", role: "Principal Scientist", email: "info@igib.res.in", phone: "+91-11-27662200" },
  "CSIR-CCMB Hyderabad": { name: "Dr. Vinay K. Nandicoori", role: "Director, CCMB", email: "info@ccmb.res.in", phone: "+91-40-27160222" },
  "IndiGen Programme (CSIR)": { name: "Dr. Sridhar Sivasubbu", role: "Programme Coordinator, IndiGen", email: "indigen@igib.res.in", phone: "+91-11-27662200" },
  "Genome India Project": { name: "Dr. K. VijayRaghavan", role: "Principal Scientific Adviser (retd.)", email: "genomeindiaproject@dbtindia.gov.in", phone: "+91-11-24362800" },
  "Karnataka Health Promotion Trust": { name: "Dr. Krishnamurthy", role: "Executive Director", email: "info@khpt.org", phone: "+91-80-22260811" },
  "Piramal Swasthya": { name: "Dr. Swati Piramal", role: "Vice Chairperson, Piramal", email: "info@piramalswasthya.org", phone: "+91-22-30466666" },
  "Max Healthcare Institute": { name: "Dr. Abhay Soi", role: "Chairman & MD", email: "feedback@maxhealthcare.in", phone: "+91-11-26515050" },
  "Narayana Health": { name: "Dr. Devi Shetty", role: "Founder & Chairman", email: "feedback@narayanahealth.org", phone: "+91-80-71222222" },
  "Aster DM Healthcare": { name: "Dr. Azad Moopen", role: "Founder & Chairman", email: "care@asterindia.com", phone: "+91-484-6699999" },
  "SCTIMST Trivandrum": { name: "Dr. Asha Kishore", role: "Director, SCTIMST", email: "director@sctimst.ac.in", phone: "+91-471-2524269" },
  "PGIMSR (ESI) Delhi": { name: "Dr. Avtar Singh Bisht", role: "Medical Superintendent", email: "ms@esichospitalbasaidarapur.org", phone: "+91-11-25861929" },
  "SRMC (Sri Ramachandra Medical College)": { name: "Dr. B.V. Adkoli", role: "Principal & Dean", email: "principal@sriramachandra.edu.in", phone: "+91-44-45928500" },
  "RTIICS Kolkata": { name: "Dr. Subrata Mitra", role: "Director & Principal", email: "info@rtiics.org", phone: "+91-33-25572073" },
  "NIMHNS (National Institute of Mental Health)": { name: "Dr. Ramesh Yadav", role: "Director", email: "nimhns@nimhns.in" },
  "NPCB (National Programme for Control of Blindness)": { name: "Dr. Rajendra Prasad", role: "Programme Director", email: "npcb@npcb.nic.in", phone: "+91-11-23389539" },
  "Aravind Eye Care System": { name: "Dr. R. Kim", role: "Medical Director, Aravind Madurai", email: "aravind@aravind.org", phone: "+91-452-4356100" },
  "Sankara Nethralaya": { name: "Dr. Lingam Gopal", role: "Vice Chairman", email: "snec@sankaranethralaya.org", phone: "+91-44-28271616" },
  "National Institute of Nutrition (NIN)": { name: "Dr. Hemalatha R", role: "Director, NIN", email: "director@nin.res.in", phone: "+91-40-27197334" },
  "Hinduja Hospital Mumbai": { name: "Dr. Sujit Chatterjee", role: "CEO, Hinduja Hospital", email: "info@hindujahospital.com", phone: "+91-22-24445555" },
  "Kokilaben Dhirubhai Ambani Hospital": { name: "Dr. Santosh Shetty", role: "CEO, Kokilaben Hospital", email: "info@kokilabenhospital.com", phone: "+91-22-30999999" },
  "HCG Oncology": { name: "Dr. B.S. Ajaikumar", role: "Founder & Executive Chairman", email: "info@hcgoncology.com", phone: "+91-80-40206000" },
  "MediBuddy / DocsApp": { name: "Mr. Satish Kannan", role: "CEO & Co-founder", email: "support@medibuddy.in", phone: "+91-80-67266726" },
  "Practo Technologies": { name: "Mr. Shashank ND", role: "Founder & CEO", email: "partnerships@practo.com", phone: "+91-80-30702900", linkedinUrl: "https://www.linkedin.com/company/practo/" },
  "PharmEasy / Docon Technologies": { name: "Mr. Dharmil Sheth", role: "Co-founder", email: "care@pharmeasy.in", phone: "+91-22-67295000" },
  "1mg / Tata Health": { name: "Mr. Prashant Tandon", role: "CEO, 1mg", email: "contact@1mg.com", phone: "+91-124-4752000", linkedinUrl: "https://www.linkedin.com/company/1mgdotcom/" },
};

export async function seedContacts() {
  const orgs = await db.select({ id: organisationsTable.id, name: organisationsTable.name }).from(organisationsTable);

  let inserted = 0;

  for (const org of orgs) {
    const contactData = contactsByOrg[org.name];
    if (!contactData) {
      await db.insert(contactsTable).values({
        orgId: org.id,
        name: `Director, ${org.name.split(" ").slice(0, 3).join(" ")}`,
        role: "Director / Head of Research",
        status: "identified",
      }).onConflictDoNothing();
      inserted++;
      continue;
    }

    await db.insert(contactsTable).values({
      orgId: org.id,
      name: contactData.name,
      role: contactData.role,
      email: contactData.email ?? null,
      phone: contactData.phone ?? null,
      linkedinUrl: contactData.linkedinUrl ?? null,
      status: "identified",
    }).onConflictDoNothing();
    inserted++;
  }

  return inserted;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log("🌱 Seeding contacts for all organisations...");
  seedContacts()
    .then(count => {
      console.log(`✅ Inserted ${count} contacts`);
      console.log("🎉 Contact seeding complete!");
      process.exit(0);
    })
    .catch(err => {
      console.error("Contact seed failed:", err);
      process.exit(1);
    });
}
