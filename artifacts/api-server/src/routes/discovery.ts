import { Router } from "express";
import axios from "axios";
import { db, organisationsTable } from "@workspace/db";
import { sql } from "drizzle-orm";
import { requireAuth, requireEditor } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

function extractDomain(website: string | null | undefined): string | null {
  if (!website) return null;
  try {
    const url = new URL(website.startsWith("http") ? website : `https://${website}`);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

function guessCategory(name: string, description: string): "research" | "government" | "hospital" | "lab" {
  const text = (name + " " + description).toLowerCase();
  if (text.includes("ministry") || text.includes("government") || text.includes("national health") || text.includes("icmr") || text.includes("mohfw")) return "government";
  if (text.includes("hospital") || text.includes("aiims") || text.includes("cmc") || text.includes("pgimer") || text.includes("medical college")) return "hospital";
  if (text.includes("lab") || text.includes("diagnostics") || text.includes("pathlab") || text.includes("thyrocare") || text.includes("metropolis")) return "lab";
  return "research";
}

async function checkDuplicate(website: string | null): Promise<{ isDuplicate: boolean; existingOrgId?: number }> {
  if (!website) return { isDuplicate: false };
  const domain = extractDomain(website);
  if (!domain) return { isDuplicate: false };
  const existing = await db.select().from(organisationsTable).where(
    sql`${organisationsTable.website} LIKE ${"%" + domain + "%"}`
  ).limit(1);
  if (existing.length > 0) return { isDuplicate: true, existingOrgId: existing[0].id };
  return { isDuplicate: false };
}

router.post("/discovery/search", requireEditor, async (req, res) => {
  try {
    const { query } = req.body;
    if (!query) {
      res.status(400).json({ error: "BadRequest", message: "query required" });
      return;
    }

    const hunterKey = process.env["HUNTER_API_KEY"];
    const candidates: any[] = [];

    try {
      const searchUrl = `https://serpapi.com/search.json?q=${encodeURIComponent(query + " India research data")}&num=10&api_key=demo`;
      const searchRes = await axios.get(searchUrl, { timeout: 5000 }).catch(() => null);

      if (searchRes?.data?.organic_results) {
        for (const result of searchRes.data.organic_results.slice(0, 8)) {
          const website = result.link || null;
          const name = result.title?.split(" - ")[0] || result.title || "Unknown";
          const description = result.snippet || "";
          const category = guessCategory(name, description);
          const dupCheck = await checkDuplicate(website);

          let suggestedEmail: string | null = null;
          let emailConfidence: string | null = null;

          if (hunterKey && website) {
            const domain = extractDomain(website);
            if (domain) {
              try {
                const hunterRes = await axios.get(
                  `https://api.hunter.io/v2/domain-search?domain=${domain}&api_key=${hunterKey}&limit=1`,
                  { timeout: 3000 }
                );
                const emails = hunterRes.data?.data?.emails;
                if (emails && emails.length > 0) {
                  suggestedEmail = emails[0].value;
                  emailConfidence = emails[0].confidence ? `${emails[0].confidence}%` : null;
                }
              } catch {}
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
            existingOrgId: dupCheck.existingOrgId || null,
          });
        }
      }
    } catch (searchErr) {
      req.log.warn({ searchErr }, "Search API failed, returning empty candidates");
    }

    if (candidates.length === 0) {
      const mockCandidates = [
        {
          name: `Results for "${query}" - Search API not configured`,
          website: null,
          description: "Configure a search API (SerpAPI) to enable live discovery. Hunter.io key is used for email lookup.",
          suggestedCategory: "research" as const,
          suggestedContactName: null,
          suggestedContactRole: null,
          suggestedEmail: null,
          emailConfidence: null,
          isDuplicate: false,
          existingOrgId: null,
        }
      ];
      res.json(mockCandidates);
      return;
    }

    res.json(candidates);
  } catch (err) {
    req.log.error({ err }, "Discovery search error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

export default router;
