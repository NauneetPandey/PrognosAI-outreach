import { Router } from "express";
import axios from "axios";
import { db, organisationsTable } from "@workspace/db";
import { ilike } from "drizzle-orm";
import { requireAuth, requireEditor } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

type OrgCategory = "research" | "government" | "hospital" | "lab";

interface DiscoveryCandidate {
  name: string;
  website: string | null;
  description: string;
  suggestedCategory: OrgCategory;
  suggestedContactName: string | null;
  suggestedContactRole: string | null;
  suggestedEmail: string | null;
  emailConfidence: string | null;
  isDuplicate: boolean;
  existingOrgId: number | null;
}

function extractDomain(website: string | null | undefined): string | null {
  if (!website) return null;
  try {
    const url = new URL(website.startsWith("http") ? website : `https://${website}`);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

function guessCategory(name: string, description: string): OrgCategory {
  const text = (name + " " + description).toLowerCase();
  if (text.includes("ministry") || text.includes("government") || text.includes("national health") || text.includes("icmr") || text.includes("mohfw")) return "government";
  if (text.includes("hospital") || text.includes("aiims") || text.includes("cmc") || text.includes("pgimer") || text.includes("medical college")) return "hospital";
  if (text.includes("lab") || text.includes("diagnostics") || text.includes("pathlab") || text.includes("thyrocare") || text.includes("metropolis")) return "lab";
  return "research";
}

async function checkDuplicate(website: string | null): Promise<{ isDuplicate: boolean; existingOrgId: number | null }> {
  if (!website) return { isDuplicate: false, existingOrgId: null };
  const domain = extractDomain(website);
  if (!domain) return { isDuplicate: false, existingOrgId: null };
  const existing = await db.select().from(organisationsTable)
    .where(ilike(organisationsTable.website, `%${domain}%`))
    .limit(1);
  if (existing.length > 0) return { isDuplicate: true, existingOrgId: existing[0].id };
  return { isDuplicate: false, existingOrgId: null };
}

router.post("/discovery/search", requireEditor, async (req, res) => {
  try {
    const { query } = req.body;
    if (!query || typeof query !== "string") {
      res.status(400).json({ error: "BadRequest", message: "query required" });
      return;
    }

    const serpApiKey = process.env["SERPAPI_KEY"];
    const hunterKey = process.env["HUNTER_API_KEY"];

    if (!serpApiKey) {
      res.status(503).json({
        error: "ServiceUnavailable",
        message: "Discovery requires a SERPAPI_KEY environment variable. Add your SerpAPI key to enable live web search."
      });
      return;
    }

    const candidates: DiscoveryCandidate[] = [];

    try {
      const searchUrl = `https://serpapi.com/search.json?q=${encodeURIComponent(query + " India research data")}&num=10&api_key=${serpApiKey}`;
      const searchRes = await axios.get<{ organic_results?: Array<{ link?: string; title?: string; snippet?: string }> }>(
        searchUrl, { timeout: 8000 }
      ).catch(() => null);

      if (searchRes?.data?.organic_results) {
        for (const result of searchRes.data.organic_results.slice(0, 8)) {
          const website = result.link ?? null;
          const name = result.title?.split(" - ")[0] ?? result.title ?? "Unknown";
          const description = result.snippet ?? "";
          const category = guessCategory(name, description);
          const dupCheck = await checkDuplicate(website);

          let suggestedEmail: string | null = null;
          let emailConfidence: string | null = null;

          if (hunterKey && website) {
            const domain = extractDomain(website);
            if (domain) {
              try {
                const hunterRes = await axios.get<{
                  data?: { emails?: Array<{ value: string; confidence?: number }> }
                }>(
                  `https://api.hunter.io/v2/domain-search?domain=${domain}&api_key=${hunterKey}&limit=1`,
                  { timeout: 3000 }
                );
                const emails = hunterRes.data?.data?.emails;
                if (emails && emails.length > 0) {
                  suggestedEmail = emails[0].value;
                  emailConfidence = emails[0].confidence != null ? `${emails[0].confidence}%` : null;
                }
              } catch {
                // Hunter.io lookup failed — skip email for this result
              }
            }
          }

          candidates.push({
            name,
            website,
            description,
            suggestedCategory: category,
            suggestedContactName: null,
            suggestedContactRole: null,
            suggestedEmail,
            emailConfidence,
            isDuplicate: dupCheck.isDuplicate,
            existingOrgId: dupCheck.existingOrgId,
          });
        }
      }
    } catch (searchErr) {
      req.log.warn({ searchErr }, "SerpAPI search failed");
      res.status(502).json({ error: "BadGateway", message: "Search API request failed. Check SERPAPI_KEY validity." });
      return;
    }

    res.json(candidates);
  } catch (err) {
    req.log.error({ err }, "Discovery search error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

export default router;
