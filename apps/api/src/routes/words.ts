// Words API routes - Search and vocabulary management
import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { db, words, wordMeanings, collections, collectionWords } from '../db/index.js';
import { eq, ilike, sql, and, inArray, desc } from 'drizzle-orm';

// External Dictionary API service
class DictionaryService {
  private static async fetchWordDefinition(word: string): Promise<any> {
    try {
      // Use Free Dictionary API
      const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
      
      if (!response.ok) {
        throw new Error(`Dictionary API returned ${response.status}`);
      }
      
      const data = await response.json();
      return data[0]; // Return first entry
    } catch (error) {
      console.warn(`Failed to fetch definition for "${word}":`, error);
      return null;
    }
  }

  static async createWordFromDictionary(searchWord: string): Promise<any | null> {
    const dictionaryEntry = await this.fetchWordDefinition(searchWord);
    
    if (!dictionaryEntry) {
      return null;
    }

    // Extract pronunciation
    const pronunciation = dictionaryEntry.phonetics?.find((p: any) => p.text)?.text || null;

    // Extract meanings and create meanings array
    const meaningsJson = [];
    if (dictionaryEntry.meanings && Array.isArray(dictionaryEntry.meanings)) {
      for (const meaning of dictionaryEntry.meanings.slice(0, 3)) { // Limit to first 3 meanings
        const definitions = meaning.definitions?.slice(0, 2) || []; // Limit to 2 definitions per part of speech
        
        for (const def of definitions) {
          meaningsJson.push({
            partOfSpeech: meaning.partOfSpeech || null,
            definition: def.definition || '',
            exampleSentence: def.example || null,
            contextTags: null,
          });
        }
      }
    }

    if (meaningsJson.length === 0) {
      // Fallback if no meanings found
      meaningsJson.push({
        partOfSpeech: null,
        definition: `A word in the English language: ${searchWord}`,
        exampleSentence: null,
        contextTags: null,
      });
    }

    // Determine difficulty level based on word characteristics
    let difficultyLevel = 1;
    if (searchWord.length > 8) difficultyLevel = 2;
    if (searchWord.length > 12 || meaningsJson.length > 2) difficultyLevel = 3;

    // Create word in database
    try {
      const newWord = await db.insert(words).values({
        word: searchWord.toLowerCase(),
        pronunciation,
        difficultyLevel,
        isAdultContent: false,
        moderationStatus: 'approved', // Auto-approve dictionary words
        meaningsJson,
        downloadPriority: 50, // Medium priority for auto-created words
      }).returning();

      return newWord[0];
    } catch (error) {
      console.error('Error creating word in database:', error);
      return null;
    }
  }
}

export const wordsRoutes = new Hono();

// Schemas
const WordSchema = z.object({
  id: z.number(),
  word: z.string(),
  pronunciation: z.string().nullable(),
  difficultyLevel: z.number().min(1).max(3).nullable(),
  isAdultContent: z.boolean(),
  moderationStatus: z.enum(['pending', 'approved', 'rejected']),
  meaningsJson: z.array(z.object({
    partOfSpeech: z.string().nullable(),
    definition: z.string(),
    exampleSentence: z.string().nullable(),
    contextTags: z.array(z.string()).nullable(),
  })),
  downloadPriority: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const WordSearchQuerySchema = z.object({
  q: z.string().min(1).describe('Search query'),
  difficulty: z.coerce.number().min(1).max(3).optional().describe('Filter by difficulty level (1-3)'),
  limit: z.coerce.number().min(1).max(50).default(10).describe('Number of results to return'),
  offset: z.coerce.number().min(0).default(0).describe('Pagination offset'),
});

const WordSearchResponseSchema = z.object({
  words: z.array(WordSchema),
  total: z.number(),
  hasMore: z.boolean(),
  query: z.string(),
});

const CollectionSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  category: z.string().nullable(),
  isPublic: z.boolean(),
  isFeatured: z.boolean(),
  iconEmoji: z.string().nullable(),
  colorTheme: z.string().nullable(),
  wordCount: z.number(),
});

// Word Search Endpoint with User-Driven Expansion
wordsRoutes.get(
  '/search',
  zValidator('query', WordSearchQuerySchema),
  async (c) => {
    try {
      const { q, difficulty, limit, offset } = c.req.valid('query');
      const searchQuery = q.trim().toLowerCase();

      // Build where conditions
      const conditions = [
        eq(words.moderationStatus, 'approved'),
        ilike(words.word, `%${searchQuery}%`),
      ];

      if (difficulty) {
        conditions.push(eq(words.difficultyLevel, difficulty));
      }

      // Get total count
      const totalResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(words)
        .where(and(...conditions));

      let total = totalResult[0]?.count || 0;

      // Get paginated results
      let searchResults = await db
        .select({
          id: words.id,
          word: words.word,
          pronunciation: words.pronunciation,
          difficultyLevel: words.difficultyLevel,
          isAdultContent: words.isAdultContent,
          moderationStatus: words.moderationStatus,
          meaningsJson: words.meaningsJson,
          downloadPriority: words.downloadPriority,
          createdAt: words.createdAt,
          updatedAt: words.updatedAt,
        })
        .from(words)
        .where(and(...conditions))
        .orderBy(desc(words.downloadPriority), words.word)
        .limit(limit)
        .offset(offset);

      // User-Driven Expansion: Create word if no results found on first page
      if (offset === 0 && total === 0 && searchQuery.length >= 2 && searchQuery.length <= 50) {
        console.log(`No results found for "${searchQuery}". Attempting to create from dictionary...`);
        // Check if we have an exact match (to avoid duplicates)
        const exactMatch = await db
          .select({ count: sql<number>`count(*)` })
          .from(words)
          .where(and(
            eq(words.moderationStatus, 'approved'),
            eq(words.word, searchQuery)
          ));

        if (exactMatch[0]?.count === 0) {
          console.log(`Attempting to create word: "${searchQuery}" from external dictionary`);
          
          // Try to create word from external dictionary
          const newWord = await DictionaryService.createWordFromDictionary(searchQuery);
          
          if (newWord) {
            console.log(`Successfully created word: "${searchQuery}" with ID: ${newWord.id}`);
            
            // Add the new word to search results
            searchResults = [{
              id: newWord.id,
              word: newWord.word,
              pronunciation: newWord.pronunciation,
              difficultyLevel: newWord.difficultyLevel,
              isAdultContent: newWord.isAdultContent,
              moderationStatus: newWord.moderationStatus,
              meaningsJson: newWord.meaningsJson,
              downloadPriority: newWord.downloadPriority,
              createdAt: newWord.createdAt,
              updatedAt: newWord.updatedAt,
            }, ...searchResults];
            
            total = 1;
          } else {
            console.log(`Failed to create word: "${searchQuery}" from external dictionary`);
          }
        }
      }

      return c.json({
        words: searchResults.map(word => ({
          ...word,
          createdAt: word.createdAt?.toISOString() || '',
          updatedAt: word.updatedAt?.toISOString() || '',
          meaningsJson: word.meaningsJson || [],
        })),
        total,
        hasMore: offset + limit < total,
        query: q,
      });
    } catch (error) {
      console.error('Word search error:', error);
      return c.json({
        error: 'Search failed',
        details: [error instanceof Error ? error.message : 'Unknown error'],
      }, 400);
    }
  }
);

// Get Word by ID
wordsRoutes.get(
  '/:id',
  async (c) => {
    try {
      const id = Number(c.req.param('id'));

      const word = await db
        .select()
        .from(words)
        .where(and(
          eq(words.id, id),
          eq(words.moderationStatus, 'approved')
        ))
        .limit(1);

      if (!word.length) {
        return c.json({
          error: 'Not Found',
          message: 'Word not found or not approved',
        }, 404);
      }

      const wordData = word[0];
      return c.json({
        ...wordData,
        createdAt: wordData.createdAt?.toISOString() || '',
        updatedAt: wordData.updatedAt?.toISOString() || '',
        meaningsJson: wordData.meaningsJson || [],
      });
    } catch (error) {
      console.error('Get word error:', error);
      return c.json({
        error: 'Failed to retrieve word',
        message: error instanceof Error ? error.message : 'Unknown error',
      }, 500);
    }
  }
);

// Get Collections
wordsRoutes.get('/collections', async (c) => {
    try {
      const collectionsData = await db
        .select({
          id: collections.id,
          name: collections.name,
          description: collections.description,
          category: collections.category,
          isPublic: collections.isPublic,
          isFeatured: collections.isFeatured,
          iconEmoji: collections.iconEmoji,
          colorTheme: collections.colorTheme,
          wordCount: sql<number>`count(${collectionWords.wordId})`.as('wordCount'),
        })
        .from(collections)
        .leftJoin(collectionWords, eq(collections.id, collectionWords.collectionId))
        .where(eq(collections.isPublic, true))
        .groupBy(collections.id)
        .orderBy(desc(collections.isFeatured), collections.name);

      return c.json({
        collections: collectionsData.map(collection => ({
          ...collection,
          wordCount: collection.wordCount || 0,
        })),
      });
    } catch (error) {
      console.error('Get collections error:', error);
      return c.json({
        error: 'Failed to retrieve collections',
        message: error instanceof Error ? error.message : 'Unknown error',
      }, 500);
    }
  }
);

// Get Collection Words
wordsRoutes.get('/collections/:id/words', async (c) => {
    try {
      const id = Number(c.req.param('id'));

      // Get collection info
      const collection = await db
        .select()
        .from(collections)
        .where(and(
          eq(collections.id, id),
          eq(collections.isPublic, true)
        ))
        .limit(1);

      if (!collection.length) {
        return c.json({
          error: 'Not Found',
          message: 'Collection not found or not public',
        }, 404);
      }

      // Get words in collection
      const collectionWordsData = await db
        .select({
          id: words.id,
          word: words.word,
          pronunciation: words.pronunciation,
          difficultyLevel: words.difficultyLevel,
          isAdultContent: words.isAdultContent,
          moderationStatus: words.moderationStatus,
          meaningsJson: words.meaningsJson,
          downloadPriority: words.downloadPriority,
          createdAt: words.createdAt,
          updatedAt: words.updatedAt,
          sortOrder: collectionWords.sortOrder,
        })
        .from(words)
        .innerJoin(collectionWords, eq(words.id, collectionWords.wordId))
        .where(and(
          eq(collectionWords.collectionId, id),
          eq(words.moderationStatus, 'approved')
        ))
        .orderBy(collectionWords.sortOrder, words.word);

      return c.json({
        collection: {
          ...collection[0],
          wordCount: collectionWordsData.length,
        },
        words: collectionWordsData.map(word => ({
          id: word.id,
          word: word.word,
          pronunciation: word.pronunciation,
          difficultyLevel: word.difficultyLevel,
          isAdultContent: word.isAdultContent,
          moderationStatus: word.moderationStatus,
          meaningsJson: word.meaningsJson || [],
          downloadPriority: word.downloadPriority,
          createdAt: word.createdAt?.toISOString() || '',
          updatedAt: word.updatedAt?.toISOString() || '',
        })),
      });
    } catch (error) {
      console.error('Get collection words error:', error);
      return c.json({
        error: 'Failed to retrieve collection words',
        message: error instanceof Error ? error.message : 'Unknown error',
      }, 500);
    }
  }
);