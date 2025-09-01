import { Router } from "express";
import { db } from "../db";
import { searchIndex, meetings, clients, emailThreads } from "@shared/schema";
import { eq, and, ilike, or, desc } from "drizzle-orm";

const router = Router();

// Search across all content
router.get("/", async (req: any, res) => {
  try {
    const query = req.query.q as string;
    const userId = req.session?.userId || 'demo-user';

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!query || query.length < 2) {
      return res.json([]);
    }

    // Search in search index for fast results
    const searchResults = await db
      .select({
        id: searchIndex.id,
        contentType: searchIndex.contentType,
        contentId: searchIndex.contentId,
        title: searchIndex.title,
        content: searchIndex.content,
        createdAt: searchIndex.createdAt,
      })
      .from(searchIndex)
      .where(
        and(
          eq(searchIndex.userId, userId),
          or(
            ilike(searchIndex.title, `%${query}%`),
            ilike(searchIndex.content, `%${query}%`)
          )
        )
      )
      .orderBy(desc(searchIndex.createdAt))
      .limit(20);

    // Transform results for frontend
    const results = searchResults.map((result) => ({
      id: result.contentId,
      type: result.contentType,
      title: result.title,
      content: result.content,
      date: result.createdAt ? result.createdAt.toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      relevance: calculateRelevance(result.title + " " + result.content, query),
    }));

    // Sort by relevance
    results.sort((a, b) => b.relevance - a.relevance);

    res.json(results);
  } catch (error) {
    console.error("Search error:", error);
    res.status(500).json({ error: "Search failed" });
  }
});

// Simple relevance scoring
function calculateRelevance(text: string, query: string): number {
  const textLower = text.toLowerCase();
  const queryLower = query.toLowerCase();
  
  let score = 0;
  
  // Exact phrase match
  if (textLower.includes(queryLower)) {
    score += 100;
  }
  
  // Word matches
  const queryWords = queryLower.split(' ');
  const textWords = textLower.split(' ');
  
  queryWords.forEach(word => {
    if (textWords.includes(word)) {
      score += 10;
    }
  });
  
  return score;
}

export default router;