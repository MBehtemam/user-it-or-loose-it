// Words API routes - Search and vocabulary management
import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { db, words, wordMeanings, collections, collectionWords } from '../db/index.js';
import { eq, ilike, sql, and, inArray, desc } from 'drizzle-orm';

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

// Word Search Endpoint
wordsRoutes.get(
  '/search',
  zValidator('query', WordSearchQuerySchema),
  async (c) => {
    try {
      const { q, difficulty, limit, offset } = c.req.valid('query');

      // Build where conditions
      const conditions = [
        eq(words.moderationStatus, 'approved'),
        ilike(words.word, `%${q}%`),
      ];

      if (difficulty) {
        conditions.push(eq(words.difficultyLevel, difficulty));
      }

      // Get total count
      const totalResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(words)
        .where(and(...conditions));

      const total = totalResult[0]?.count || 0;

      // Get paginated results
      const searchResults = await db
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