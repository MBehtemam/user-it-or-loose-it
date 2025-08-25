// Profiles API routes - User profile and progress management
import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { db, userProfiles, mobileUserProgress, userConversations } from '../db/index.js';
import { eq, sql, and, desc } from 'drizzle-orm';

export const profileRoutes = new Hono();

// Mock authentication middleware
profileRoutes.use('*', async (c, next) => {
  // In a real app, this would validate JWT tokens
  // For now, we'll use a test user ID
  await next();
});

// Schemas
const UserProfileSchema = z.object({
  id: z.string(),
  displayName: z.string().nullable(),
  currentLevel: z.number(),
  totalWordsLearned: z.number(),
  streakDays: z.number(),
  longestStreak: z.number(),
  lastActivityAt: z.string(),
  preferredDifficulty: z.number().min(1).max(3),
  learningGoals: z.array(z.string()),
  dailyWordTarget: z.number(),
  reminderEnabled: z.boolean(),
  reminderTime: z.string(),
  themePreference: z.enum(['light', 'dark', 'system']),
  languageInterface: z.string(),
  preferencesJson: z.record(z.any()),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const UpdateProfileSchema = z.object({
  displayName: z.string().min(2).max(255).optional(),
  preferredDifficulty: z.number().min(1).max(3).optional(),
  learningGoals: z.array(z.string()).optional(),
  dailyWordTarget: z.number().min(1).max(100).optional(),
  reminderEnabled: z.boolean().optional(),
  reminderTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/).optional(),
  themePreference: z.enum(['light', 'dark', 'system']).optional(),
  languageInterface: z.string().optional(),
  preferencesJson: z.record(z.any()).optional(),
});

const UserProgressSchema = z.object({
  id: z.number(),
  wordId: z.number(),
  isFavorite: z.boolean(),
  isBookmarked: z.boolean(),
  masteryLevel: z.number().min(0).max(5),
  interactionCount: z.number(),
  conversationCompletions: z.number(),
  lastPracticedAt: z.string(),
  firstEncounteredAt: z.string(),
});

// Get User Profile
profileRoutes.get('/me', async (c) => {
  try {
    const userId = 'test-user-id'; // Mock user ID

    const profile = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.id, userId))
      .limit(1);

    if (!profile.length) {
      return c.json({
        error: 'Not Found',
        message: 'Profile not found',
      }, 404);
    }

    const profileData = profile[0];
    return c.json({
      ...profileData,
      createdAt: profileData.createdAt?.toISOString() || '',
      updatedAt: profileData.updatedAt?.toISOString() || '',
      lastActivityAt: profileData.lastActivityAt?.toISOString() || '',
    });
  } catch (error) {
    console.error('Get profile error:', error);
    return c.json({
      error: 'Failed to get profile',
      message: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// Update User Profile
profileRoutes.put(
  '/me',
  zValidator('json', UpdateProfileSchema),
  async (c) => {
    try {
      const userId = 'test-user-id'; // Mock user ID
      const updates = c.req.valid('json');

      const updatedProfile = await db
        .update(userProfiles)
        .set({
          ...updates,
          updatedAt: new Date(),
        })
        .where(eq(userProfiles.id, userId))
        .returning();

      if (!updatedProfile.length) {
        return c.json({
          error: 'Not Found',
          message: 'Profile not found',
        }, 404);
      }

      const profileData = updatedProfile[0];
      return c.json({
        ...profileData,
        createdAt: profileData.createdAt?.toISOString() || '',
        updatedAt: profileData.updatedAt?.toISOString() || '',
        lastActivityAt: profileData.lastActivityAt?.toISOString() || '',
      });
    } catch (error) {
      console.error('Update profile error:', error);
      return c.json({
        error: 'Failed to update profile',
        message: error instanceof Error ? error.message : 'Unknown error',
      }, 500);
    }
  }
);

// Get User Statistics
profileRoutes.get('/me/statistics', async (c) => {
  try {
    const userId = 'test-user-id'; // Mock user ID

    const profile = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.id, userId))
      .limit(1);

    if (!profile.length) {
      return c.json({
        error: 'Not Found',
        message: 'Profile not found',
      }, 404);
    }

    // Get user progress statistics
    const progressStats = await db
      .select({
        totalWords: sql<number>`count(*)`.as('totalWords'),
        averageMastery: sql<number>`avg(${mobileUserProgress.masteryLevel})`.as('averageMastery'),
        totalInteractions: sql<number>`sum(${mobileUserProgress.interactionCount})`.as('totalInteractions'),
      })
      .from(mobileUserProgress)
      .where(eq(mobileUserProgress.userId, userId));

    // Get conversation statistics
    const conversationStats = await db
      .select({
        totalConversations: sql<number>`count(*)`.as('totalConversations'),
      })
      .from(userConversations)
      .where(eq(userConversations.userId, userId));

    const profileData = profile[0];
    const progress = progressStats[0];
    const conversations = conversationStats[0];

    return c.json({
      profile: {
        currentLevel: profileData.currentLevel,
        totalWordsLearned: profileData.totalWordsLearned,
        streakDays: profileData.streakDays,
        longestStreak: profileData.longestStreak,
        dailyWordTarget: profileData.dailyWordTarget,
      },
      progress: {
        totalWords: progress?.totalWords || 0,
        averageMastery: Math.round((progress?.averageMastery || 0) * 100) / 100,
        totalInteractions: progress?.totalInteractions || 0,
      },
      conversations: {
        total: conversations?.totalConversations || 0,
      },
    });
  } catch (error) {
    console.error('Get statistics error:', error);
    return c.json({
      error: 'Failed to get statistics',
      message: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// Get User Progress (with pagination)
profileRoutes.get('/me/progress', async (c) => {
  try {
    const userId = 'test-user-id'; // Mock user ID
    const limit = Number(c.req.query('limit')) || 20;
    const offset = Number(c.req.query('offset')) || 0;

    const userProgress = await db
      .select({
        id: mobileUserProgress.id,
        wordId: mobileUserProgress.wordId,
        masteryLevel: mobileUserProgress.masteryLevel,
        interactionCount: mobileUserProgress.interactionCount,
        conversationCompletions: mobileUserProgress.conversationCompletions,
        lastPracticedAt: mobileUserProgress.lastPracticedAt,
        firstEncounteredAt: mobileUserProgress.firstEncounteredAt,
      })
      .from(mobileUserProgress)
      .where(eq(mobileUserProgress.userId, userId))
      .orderBy(desc(mobileUserProgress.lastPracticedAt))
      .limit(limit)
      .offset(offset);

    // Get total count
    const totalResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(mobileUserProgress)
      .where(eq(mobileUserProgress.userId, userId));

    const total = totalResult[0]?.count || 0;

    return c.json({
      progress: userProgress.map(item => ({
        ...item,
        lastPracticedAt: item.lastPracticedAt?.toISOString() || '',
        firstEncounteredAt: item.firstEncounteredAt?.toISOString() || '',
      })),
      total,
      hasMore: offset + limit < total,
    });
  } catch (error) {
    console.error('Get progress error:', error);
    return c.json({
      error: 'Failed to get progress',
      message: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});