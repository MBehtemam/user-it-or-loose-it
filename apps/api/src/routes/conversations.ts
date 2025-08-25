// Conversations API routes - AI conversation generation and management
import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { db, conversations, words, userConversations } from '../db/index.js';
import { eq, and, inArray, sql } from 'drizzle-orm';
import { aiService } from '../services/aiService.js';

export const conversationsRoutes = new Hono();

// Test AI Connection Endpoint
conversationsRoutes.get('/ai-status', async (c) => {
  try {
    const isConnected = await aiService.testConnection();
    return c.json({
      status: isConnected ? 'connected' : 'disconnected',
      model: process.env.AI_MODEL,
      baseUrl: process.env.AI_BASE_URL,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return c.json({
      status: 'error',
      error: error instanceof Error ? error.message : 'Unknown error',
      model: process.env.AI_MODEL,
      baseUrl: process.env.AI_BASE_URL,
    }, 500);
  }
});

// Schemas
const ConversationMessageSchema = z.object({
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string(),
  timestamp: z.string(),
});

const ConversationSchema = z.object({
  id: z.string(),
  wordIds: z.array(z.number()),
  difficultyLevel: z.number().min(1).max(3),
  conversationData: z.object({
    title: z.string(),
    scenario: z.string(),
    messages: z.array(ConversationMessageSchema),
    targetWords: z.array(z.string()),
    learningObjectives: z.array(z.string()),
  }),
  generationPrompt: z.string().nullable(),
  aiModelUsed: z.string(),
  generationCost: z.string().nullable(),
  estimatedDurationSeconds: z.number().nullable(),
  audioAvailable: z.boolean(),
  downloadSizeKb: z.number().nullable(),
  mobileOptimized: z.boolean(),
  cacheHitCount: z.number(),
  lastAccessedAt: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const GenerateConversationRequestSchema = z.object({
  wordIds: z.array(z.number()).min(1).max(10).describe('Array of word IDs to include in conversation (1-10 words)'),
  difficultyLevel: z.number().min(1).max(3).describe('Conversation difficulty: 1=Beginner, 2=Intermediate, 3=Advanced'),
  scenario: z.string().optional().describe('Optional scenario context (e.g., "ordering coffee", "job interview")'),
  userPreferences: z.object({
    conversationLength: z.enum(['short', 'medium', 'long']).default('medium'),
    focusAreas: z.array(z.enum(['pronunciation', 'grammar', 'vocabulary', 'fluency'])).default(['vocabulary']),
  }).optional(),
});

const ConversationListQuerySchema = z.object({
  limit: z.coerce.number().min(1).max(50).default(20),
  offset: z.coerce.number().min(0).default(0),
  difficultyLevel: z.coerce.number().min(1).max(3).optional(),
});

// Generate Conversation Endpoint
conversationsRoutes.post(
  '/generate',
  zValidator('json', GenerateConversationRequestSchema),
  async (c) => {
    try {
      const { wordIds, difficultyLevel, scenario, userPreferences } = c.req.valid('json');

      // Check if conversation already exists in cache
      const existingConversation = await db
        .select()
        .from(conversations)
        .where(and(
          sql`${conversations.wordIds} = ${wordIds}`,
          eq(conversations.difficultyLevel, difficultyLevel)
        ))
        .limit(1);

      if (existingConversation.length > 0) {
        // Update cache hit count and return existing conversation
        const conversation = existingConversation[0];
        await db
          .update(conversations)
          .set({
            cacheHitCount: (conversation.cacheHitCount || 0) + 1,
            lastAccessedAt: new Date(),
          })
          .where(eq(conversations.id, conversation.id));

        return c.json({
          ...conversation,
          cacheHitCount: (conversation.cacheHitCount || 0) + 1,
          lastAccessedAt: new Date().toISOString(),
          createdAt: conversation.createdAt?.toISOString() || '',
          updatedAt: conversation.updatedAt?.toISOString() || '',
        });
      }

      // Verify all words exist and are approved
      const wordsData = await db
        .select()
        .from(words)
        .where(and(
          inArray(words.id, wordIds),
          eq(words.moderationStatus, 'approved')
        ));

      if (wordsData.length !== wordIds.length) {
        const foundWordIds = wordsData.map(w => w.id);
        const missingWordIds = wordIds.filter(id => !foundWordIds.includes(id));
        
        return c.json({
          error: 'Some words not found or not approved',
          missingWordIds,
        }, 404);
      }

      // Generate conversation using local LM Studio
      console.log('🤖 Generating conversation with AI service...');
      const generatedConversation = await aiService.generateConversation({
        words: wordsData.map(word => ({
          id: word.id,
          word: word.word,
          meanings: (word.meaningsJson || []) as Array<{
            definition: string;
            partOfSpeech?: string;
            example?: string;
          }>
        })),
        difficultyLevel: difficultyLevel as 1 | 2 | 3,
        scenario
      });

      // Save new conversation to database
      const newConversation = await db
        .insert(conversations)
        .values({
          wordIds,
          difficultyLevel,
          conversationData: generatedConversation,
          generationPrompt: `Generate ${difficultyLevel === 1 ? 'beginner' : difficultyLevel === 2 ? 'intermediate' : 'advanced'} conversation with words: ${wordsData.map(w => w.word).join(', ')}`,
          aiModelUsed: process.env.AI_MODEL || 'local-deepseek',
          generationCost: '0.0000', // Local model = free!
          estimatedDurationSeconds: generatedConversation.estimated_duration_seconds,
          audioAvailable: false,
          downloadSizeKb: Math.floor(JSON.stringify(generatedConversation).length / 1024),
          mobileOptimized: true,
          cacheHitCount: 0,
          lastAccessedAt: new Date(),
        })
        .returning();

      const savedConversation = newConversation[0];

      return c.json({
        ...savedConversation,
        lastAccessedAt: savedConversation.lastAccessedAt?.toISOString() || '',
        createdAt: savedConversation.createdAt?.toISOString() || '',
        updatedAt: savedConversation.updatedAt?.toISOString() || '',
      }, 201);

    } catch (error) {
      console.error('Generate conversation error:', error);
      return c.json({
        error: 'Failed to generate conversation',
        details: [error instanceof Error ? error.message : 'Unknown error'],
      }, 400);
    }
  }
);

// Get Conversation by ID
conversationsRoutes.get(
  '/:id',
  async (c) => {
    try {
      const id = c.req.param('id');

      const conversation = await db
        .select()
        .from(conversations)
        .where(eq(conversations.id, id))
        .limit(1);

      if (!conversation.length) {
        return c.json({
          error: 'Not Found',
          message: 'Conversation not found',
        }, 404);
      }

      const conversationData = conversation[0];

      // Update access time and hit count
      await db
        .update(conversations)
        .set({
          cacheHitCount: (conversationData.cacheHitCount || 0) + 1,
          lastAccessedAt: new Date(),
        })
        .where(eq(conversations.id, id));

      return c.json({
        ...conversationData,
        cacheHitCount: (conversationData.cacheHitCount || 0) + 1,
        lastAccessedAt: new Date().toISOString(),
        createdAt: conversationData.createdAt?.toISOString() || '',
        updatedAt: conversationData.updatedAt?.toISOString() || '',
      });

    } catch (error) {
      console.error('Get conversation error:', error);
      return c.json({
        error: 'Failed to retrieve conversation',
        message: error instanceof Error ? error.message : 'Unknown error',
      }, 500);
    }
  }
);

// List Conversations
conversationsRoutes.get(
  '/',
  zValidator('query', ConversationListQuerySchema),
  async (c) => {
    try {
      const { limit, offset, difficultyLevel } = c.req.valid('query');

      const conditions = [];
      if (difficultyLevel) {
        conditions.push(eq(conversations.difficultyLevel, difficultyLevel));
      }

      // Get total count
      const totalResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(conversations)
        .where(conditions.length > 0 ? and(...conditions) : undefined);

      const total = totalResult[0]?.count || 0;

      // Get paginated results
      const conversationsData = await db
        .select()
        .from(conversations)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(conversations.lastAccessedAt)
        .limit(limit)
        .offset(offset);

      return c.json({
        conversations: conversationsData.map(conv => ({
          ...conv,
          lastAccessedAt: conv.lastAccessedAt?.toISOString() || '',
          createdAt: conv.createdAt?.toISOString() || '',
          updatedAt: conv.updatedAt?.toISOString() || '',
        })),
        total,
        hasMore: offset + limit < total,
      });

    } catch (error) {
      console.error('List conversations error:', error);
      return c.json({
        error: 'Failed to retrieve conversations',
        message: error instanceof Error ? error.message : 'Unknown error',
      }, 500);
    }
  }
);

// Mock conversation generation function (placeholder)
function generateMockConversation(wordsData: any[], difficultyLevel: number, scenario?: string) {
  const targetWords = wordsData.map(w => w.word);
  const scenarioText = scenario || getRandomScenario();
  
  const difficulty = difficultyLevel === 1 ? 'Beginner' : difficultyLevel === 2 ? 'Intermediate' : 'Advanced';
  
  return {
    title: `${difficulty} Conversation: ${scenarioText}`,
    scenario: scenarioText,
    messages: [
      {
        role: 'system' as const,
        content: `This is a ${difficulty.toLowerCase()} level English conversation focused on the words: ${targetWords.join(', ')}. The scenario is: ${scenarioText}.`,
        timestamp: new Date().toISOString(),
      },
      {
        role: 'assistant' as const,
        content: `Hello! Let's practice English together. We'll be talking about ${scenarioText.toLowerCase()}. I'll use these words in our conversation: ${targetWords.join(', ')}. Are you ready to start?`,
        timestamp: new Date().toISOString(),
      },
      {
        role: 'user' as const,
        content: `Yes, I'm ready! I'd like to practice using these words in context.`,
        timestamp: new Date().toISOString(),
      },
      {
        role: 'assistant' as const,
        content: `Perfect! Let's begin. ${getConversationStarter(scenarioText, targetWords[0], difficultyLevel)}`,
        timestamp: new Date().toISOString(),
      },
    ],
    targetWords,
    learningObjectives: [
      `Learn to use "${targetWords[0]}" in context`,
      `Practice ${difficulty.toLowerCase()}-level conversation`,
      `Improve fluency in ${scenarioText.toLowerCase()} situations`,
    ],
  };
}

function getRandomScenario(): string {
  const scenarios = [
    'Ordering Coffee',
    'Shopping for Groceries',
    'Meeting New People',
    'Asking for Directions',
    'Restaurant Dining',
    'Travel Planning',
    'Job Interview',
    'Doctor Visit',
    'Banking',
    'Public Transportation',
  ];
  return scenarios[Math.floor(Math.random() * scenarios.length)];
}

function getConversationStarter(scenario: string, firstWord: string, difficulty: number): string {
  if (difficulty === 1) {
    return `In this ${scenario.toLowerCase()} situation, you might use the word "${firstWord}". Can you tell me what "${firstWord}" means to you?`;
  } else if (difficulty === 2) {
    return `When we're ${scenario.toLowerCase()}, the word "${firstWord}" often comes up. How would you use "${firstWord}" in a sentence?`;
  } else {
    return `Let's explore how "${firstWord}" fits into ${scenario.toLowerCase()} contexts. What nuances or implications does "${firstWord}" carry in professional or formal situations?`;
  }
}