// Drizzle ORM Schema for Mobile English Learning App
// Type-safe database operations with Supabase PostgreSQL

import { 
  pgTable, 
  serial, 
  varchar, 
  text, 
  integer, 
  boolean, 
  uuid, 
  timestamp, 
  decimal, 
  jsonb,
  time,
  check,
  unique,
  index
} from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';

// ==============================================
// CORE WORDS AND MEANINGS TABLES
// ==============================================

export const words = pgTable('words', (t) => ({
  id: t.serial('id').primaryKey(),
  word: t.varchar('word', { length: 255 }).notNull().unique(),
  pronunciation: t.varchar('pronunciation', { length: 255 }),
  difficultyLevel: t.integer('difficulty_level'),
  isAdultContent: t.boolean('is_adult_content').default(false),
  moderationStatus: t.varchar('moderation_status', { length: 20 }).default('approved'),
  meaningsJson: t.jsonb('meanings_json').default('[]').notNull(),
  downloadPriority: t.integer('download_priority').default(0),
  createdAt: t.timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: t.timestamp('updated_at', { withTimezone: true }).defaultNow(),
  createdBy: t.uuid('created_by'),
}), (table) => ({
  difficultyCheck: check('words_difficulty_check', 
    sql`${table.difficultyLevel} BETWEEN 1 AND 3`),
  moderationCheck: check('words_moderation_check',
    sql`${table.moderationStatus} IN ('pending', 'approved', 'rejected')`),
  // Indexes
  wordTrgrm: index('idx_words_word_trgm').using('gin', table.word),
  difficultyIdx: index('idx_words_difficulty').on(table.difficultyLevel),
  moderationIdx: index('idx_words_moderation_status').on(table.moderationStatus),
  downloadPriorityIdx: index('idx_words_download_priority').on(table.downloadPriority, table.difficultyLevel),
  createdAtIdx: index('idx_words_created_at').on(table.createdAt),
}));

export const wordMeanings = pgTable('word_meanings', {
  id: serial('id').primaryKey(),
  wordId: integer('word_id').references(() => words.id, { onDelete: 'cascade' }).notNull(),
  partOfSpeech: varchar('part_of_speech', { length: 50 }),
  definition: text('definition').notNull(),
  exampleSentence: text('example_sentence'),
  contextTags: text('context_tags').array(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  createdBy: uuid('created_by').references(() => authUsers.id),
}, (table) => ({
  wordIdIdx: index('idx_word_meanings_word_id').on(table.wordId),
  partOfSpeechIdx: index('idx_word_meanings_part_of_speech').on(table.partOfSpeech),
}));

// ==============================================
// AI CONVERSATIONS CACHE
// ==============================================

export const conversations = pgTable('conversations', {
  id: uuid('id').primaryKey().defaultRandom(),
  wordIds: integer('word_ids').array().notNull(),
  difficultyLevel: integer('difficulty_level').notNull(),
  conversationData: jsonb('conversation_data').notNull(),
  generationPrompt: text('generation_prompt'),
  aiModelUsed: varchar('ai_model_used', { length: 100 }).default('openai-gpt-4'),
  generationCost: decimal('generation_cost', { precision: 10, scale: 4 }).default('0'),
  estimatedDurationSeconds: integer('estimated_duration_seconds'),
  audioAvailable: boolean('audio_available').default(false),
  downloadSizeKb: integer('download_size_kb'),
  mobileOptimized: boolean('mobile_optimized').default(true),
  cacheHitCount: integer('cache_hit_count').default(0),
  lastAccessedAt: timestamp('last_accessed_at', { withTimezone: true }).defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  difficultyCheck: check('conversations_difficulty_check',
    sql`${table.difficultyLevel} BETWEEN 1 AND 3`),
  // Indexes
  wordIdsIdx: index('idx_conversations_word_ids').using('gin', table.wordIds),
  difficultyIdx: index('idx_conversations_difficulty').on(table.difficultyLevel),
  mobileOptimizedIdx: index('idx_conversations_mobile_optimized').on(table.mobileOptimized),
  cacheHitsIdx: index('idx_conversations_cache_hits').on(table.cacheHitCount),
  lastAccessedIdx: index('idx_conversations_last_accessed').on(table.lastAccessedAt),
}));

// ==============================================
// COLLECTIONS SYSTEM
// ==============================================

export const collections = pgTable('collections', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull().unique(),
  description: text('description'),
  category: varchar('category', { length: 100 }),
  isPublic: boolean('is_public').default(true),
  isFeatured: boolean('is_featured').default(false),
  iconEmoji: varchar('icon_emoji', { length: 10 }),
  colorTheme: varchar('color_theme', { length: 20 }),
  createdBy: uuid('created_by').references(() => authUsers.id),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  categoryIdx: index('idx_collections_category').on(table.category),
  publicIdx: index('idx_collections_public').on(table.isPublic),
  featuredIdx: index('idx_collections_featured').on(table.isFeatured),
}));

export const collectionWords = pgTable('collection_words', {
  id: serial('id').primaryKey(),
  collectionId: integer('collection_id').references(() => collections.id, { onDelete: 'cascade' }).notNull(),
  wordId: integer('word_id').references(() => words.id, { onDelete: 'cascade' }).notNull(),
  addedAt: timestamp('added_at', { withTimezone: true }).defaultNow(),
  addedBy: uuid('added_by').references(() => authUsers.id),
  sortOrder: integer('sort_order').default(0),
}, (table) => ({
  uniqueCollectionWord: unique().on(table.collectionId, table.wordId),
  collectionIdIdx: index('idx_collection_words_collection_id').on(table.collectionId),
  wordIdIdx: index('idx_collection_words_word_id').on(table.wordId),
  sortOrderIdx: index('idx_collection_words_sort_order').on(table.collectionId, table.sortOrder),
}));

// ==============================================
// MOBILE USER SESSIONS AND SYNC
// ==============================================

export const mobileSessions = pgTable('mobile_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => authUsers.id, { onDelete: 'cascade' }).notNull(),
  deviceId: varchar('device_id', { length: 255 }).notNull(),
  deviceName: varchar('device_name', { length: 255 }),
  platform: varchar('platform', { length: 20 }).notNull(),
  appVersion: varchar('app_version', { length: 50 }),
  lastSyncAt: timestamp('last_sync_at', { withTimezone: true }).defaultNow(),
  offlineDataSizeMb: integer('offline_data_size_mb').default(0),
  syncPending: boolean('sync_pending').default(false),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  platformCheck: check('mobile_sessions_platform_check',
    sql`${table.platform} IN ('ios', 'android')`),
  uniqueUserDevice: unique().on(table.userId, table.deviceId),
  userDeviceIdx: index('idx_mobile_sessions_user_device').on(table.userId, table.deviceId),
  activeIdx: index('idx_mobile_sessions_active').on(table.userId, table.isActive),
  syncPendingIdx: index('idx_mobile_sessions_sync_pending').on(table.syncPending),
}));

// ==============================================
// USER PROGRESS AND LEARNING ANALYTICS
// ==============================================

// Reference to Supabase auth.users (not managed by Drizzle)
export const authUsers = pgTable('users', {
  id: uuid('id').primaryKey(),
});

export const userProfiles = pgTable('user_profiles', {
  id: uuid('id').primaryKey().references(() => authUsers.id, { onDelete: 'cascade' }),
  displayName: varchar('display_name', { length: 255 }),
  currentLevel: integer('current_level').default(1),
  totalWordsLearned: integer('total_words_learned').default(0),
  streakDays: integer('streak_days').default(0),
  longestStreak: integer('longest_streak').default(0),
  lastActivityAt: timestamp('last_activity_at', { withTimezone: true }).defaultNow(),
  preferredDifficulty: integer('preferred_difficulty').default(1),
  learningGoals: text('learning_goals').array(),
  dailyWordTarget: integer('daily_word_target').default(5),
  reminderEnabled: boolean('reminder_enabled').default(true),
  reminderTime: time('reminder_time').default('09:00:00'),
  themePreference: varchar('theme_preference', { length: 20 }).default('system'),
  languageInterface: varchar('language_interface', { length: 10 }).default('en'),
  preferencesJson: jsonb('preferences_json').default('{}'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  levelCheck: check('user_profiles_level_check',
    sql`${table.currentLevel} BETWEEN 1 AND 3`),
  preferredDifficultyCheck: check('user_profiles_preferred_difficulty_check',
    sql`${table.preferredDifficulty} BETWEEN 1 AND 3`),
  themeCheck: check('user_profiles_theme_check',
    sql`${table.themePreference} IN ('light', 'dark', 'system')`),
  lastActivityIdx: index('idx_user_profiles_last_activity').on(table.lastActivityAt),
}));

export const mobileUserProgress = pgTable('mobile_user_progress', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').references(() => authUsers.id, { onDelete: 'cascade' }).notNull(),
  wordId: integer('word_id').references(() => words.id, { onDelete: 'cascade' }).notNull(),
  isFavorite: boolean('is_favorite').default(false),
  isBookmarked: boolean('is_bookmarked').default(false),
  masteryLevel: integer('mastery_level').default(0),
  timeSpentSeconds: integer('time_spent_seconds').default(0),
  interactionCount: integer('interaction_count').default(0),
  conversationCompletions: integer('conversation_completions').default(0),
  audioPracticeCount: integer('audio_practice_count').default(0),
  voiceRecordingsCount: integer('voice_recordings_count').default(0),
  firstEncounteredAt: timestamp('first_encountered_at', { withTimezone: true }).defaultNow(),
  lastPracticedAt: timestamp('last_practiced_at', { withTimezone: true }).defaultNow(),
  nextReviewAt: timestamp('next_review_at', { withTimezone: true }),
  reviewCount: integer('review_count').default(0),
  streakDays: integer('streak_days').default(0),
  lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }).defaultNow(),
  syncStatus: varchar('sync_status', { length: 20 }).default('synced'),
  offlineChangesJson: jsonb('offline_changes_json').default('{}'),
}, (table) => ({
  masteryCheck: check('mobile_user_progress_mastery_check',
    sql`${table.masteryLevel} BETWEEN 0 AND 5`),
  syncStatusCheck: check('mobile_user_progress_sync_check',
    sql`${table.syncStatus} IN ('synced', 'pending', 'conflict')`),
  uniqueUserWord: unique().on(table.userId, table.wordId),
  userRecentIdx: index('idx_mobile_progress_user_recent').on(table.userId, table.lastPracticedAt),
  wordMasteryIdx: index('idx_mobile_progress_word_mastery').on(table.wordId, table.masteryLevel),
  favoritesIdx: index('idx_mobile_progress_favorites').on(table.userId, table.isFavorite),
  nextReviewIdx: index('idx_mobile_progress_next_review').on(table.userId, table.nextReviewAt),
  syncPendingIdx: index('idx_mobile_progress_sync_pending').on(table.userId, table.syncStatus),
}));

export const userConversations = pgTable('user_conversations', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => authUsers.id, { onDelete: 'cascade' }).notNull(),
  conversationId: uuid('conversation_id').references(() => conversations.id, { onDelete: 'cascade' }).notNull(),
  sessionId: uuid('session_id').references(() => mobileSessions.id),
  completedAt: timestamp('completed_at', { withTimezone: true }).defaultNow(),
  performanceScore: decimal('performance_score', { precision: 3, scale: 2 }),
  timeSpentSeconds: integer('time_spent_seconds').notNull(),
  interactionsCount: integer('interactions_count').default(0),
  wordsLearned: integer('words_learned').default(0),
  difficultyLevel: integer('difficulty_level'),
  userRating: integer('user_rating'),
  userFeedback: text('user_feedback'),
  struggledWords: integer('struggled_words').array(),
  metadataJson: jsonb('metadata_json').default('{}'),
}, (table) => ({
  performanceCheck: check('user_conversations_performance_check',
    sql`${table.performanceScore} >= 0 AND ${table.performanceScore} <= 1`),
  ratingCheck: check('user_conversations_rating_check',
    sql`${table.userRating} BETWEEN 1 AND 5`),
  userRecentIdx: index('idx_user_conversations_user_recent').on(table.userId, table.completedAt),
  conversationIdx: index('idx_user_conversations_conversation').on(table.conversationId),
  sessionIdx: index('idx_user_conversations_session').on(table.sessionId),
  performanceIdx: index('idx_user_conversations_performance').on(table.performanceScore),
}));

// ==============================================
// ANALYTICS AND TRACKING
// ==============================================

export const mobileAnalytics = pgTable('mobile_analytics', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').references(() => authUsers.id),
  sessionId: uuid('session_id').references(() => mobileSessions.id),
  eventType: varchar('event_type', { length: 50 }).notNull(),
  eventData: jsonb('event_data').default('{}'),
  screenName: varchar('screen_name', { length: 100 }),
  deviceInfo: jsonb('device_info').default('{}'),
  networkType: varchar('network_type', { length: 20 }),
  appVersion: varchar('app_version', { length: 50 }),
  durationMs: integer('duration_ms'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  userTimeIdx: index('idx_mobile_analytics_user_time').on(table.userId, table.createdAt),
  eventTypeIdx: index('idx_mobile_analytics_event_type').on(table.eventType, table.createdAt),
  sessionIdx: index('idx_mobile_analytics_session').on(table.sessionId, table.createdAt),
}));

export const wordSearchAnalytics = pgTable('word_search_analytics', {
  id: serial('id').primaryKey(),
  wordSearched: varchar('word_searched', { length: 255 }).notNull(),
  searchCount: integer('search_count').default(1),
  lastSearchedAt: timestamp('last_searched_at', { withTimezone: true }).defaultNow(),
  userId: uuid('user_id').references(() => authUsers.id),
  foundResults: boolean('found_results').default(true),
  resultCount: integer('result_count').default(0),
  createdConversation: boolean('created_conversation').default(false),
}, (table) => ({
  wordIdx: index('idx_word_search_analytics_word').on(table.wordSearched),
  timeIdx: index('idx_word_search_analytics_time').on(table.lastSearchedAt),
}));

export const conversationGenerationAnalytics = pgTable('conversation_generation_analytics', {
  id: serial('id').primaryKey(),
  wordIds: integer('word_ids').array().notNull(),
  difficultyLevel: integer('difficulty_level').notNull(),
  generationTimeMs: integer('generation_time_ms').notNull(),
  aiModelUsed: varchar('ai_model_used', { length: 100 }).notNull(),
  aiCost: decimal('ai_cost', { precision: 10, scale: 4 }).default('0'),
  promptTokens: integer('prompt_tokens'),
  completionTokens: integer('completion_tokens'),
  totalTokens: integer('total_tokens'),
  success: boolean('success').default(true),
  errorMessage: text('error_message'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

// ==============================================
// CONTENT MODERATION
// ==============================================

export const moderationLog = pgTable('moderation_log', {
  id: serial('id').primaryKey(),
  contentType: varchar('content_type', { length: 50 }).notNull(),
  contentId: varchar('content_id', { length: 255 }).notNull(),
  contentPreview: text('content_preview'),
  moderatorId: uuid('moderator_id').references(() => authUsers.id),
  action: varchar('action', { length: 20 }).notNull(),
  reason: text('reason'),
  automated: boolean('automated').default(false),
  aiConfidenceScore: decimal('ai_confidence_score', { precision: 3, scale: 2 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  contentTypeCheck: check('moderation_log_content_type_check',
    sql`${table.contentType} IN ('word', 'conversation', 'user_submission', 'user_content')`),
  actionCheck: check('moderation_log_action_check',
    sql`${table.action} IN ('approve', 'reject', 'flag', 'review', 'auto_approve', 'auto_reject')`),
  contentIdx: index('idx_moderation_log_content').on(table.contentType, table.contentId),
  actionIdx: index('idx_moderation_log_action').on(table.action, table.createdAt),
  automatedIdx: index('idx_moderation_log_automated').on(table.automated, table.createdAt),
}));

export const userReports = pgTable('user_reports', {
  id: serial('id').primaryKey(),
  reporterId: uuid('reporter_id').references(() => authUsers.id),
  contentType: varchar('content_type', { length: 50 }).notNull(),
  contentId: varchar('content_id', { length: 255 }).notNull(),
  reason: varchar('reason', { length: 100 }).notNull(),
  description: text('description'),
  status: varchar('status', { length: 20 }).default('pending'),
  reviewedBy: uuid('reviewed_by').references(() => authUsers.id),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  resolutionNotes: text('resolution_notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  statusCheck: check('user_reports_status_check',
    sql`${table.status} IN ('pending', 'reviewed', 'resolved', 'dismissed')`),
  statusIdx: index('idx_user_reports_status').on(table.status, table.createdAt),
  contentIdx: index('idx_user_reports_content').on(table.contentType, table.contentId),
}));

// ==============================================
// RELATIONS
// ==============================================

export const wordsRelations = relations(words, ({ many, one }) => ({
  meanings: many(wordMeanings),
  collectionWords: many(collectionWords),
  userProgress: many(mobileUserProgress),
  creator: one(authUsers, {
    fields: [words.createdBy],
    references: [authUsers.id],
  }),
}));

export const wordMeaningsRelations = relations(wordMeanings, ({ one }) => ({
  word: one(words, {
    fields: [wordMeanings.wordId],
    references: [words.id],
  }),
  creator: one(authUsers, {
    fields: [wordMeanings.createdBy],
    references: [authUsers.id],
  }),
}));

export const conversationsRelations = relations(conversations, ({ many }) => ({
  userConversations: many(userConversations),
}));

export const collectionsRelations = relations(collections, ({ many, one }) => ({
  collectionWords: many(collectionWords),
  creator: one(authUsers, {
    fields: [collections.createdBy],
    references: [authUsers.id],
  }),
}));

export const collectionWordsRelations = relations(collectionWords, ({ one }) => ({
  collection: one(collections, {
    fields: [collectionWords.collectionId],
    references: [collections.id],
  }),
  word: one(words, {
    fields: [collectionWords.wordId],
    references: [words.id],
  }),
  addedByUser: one(authUsers, {
    fields: [collectionWords.addedBy],
    references: [authUsers.id],
  }),
}));

export const userProfilesRelations = relations(userProfiles, ({ one, many }) => ({
  user: one(authUsers, {
    fields: [userProfiles.id],
    references: [authUsers.id],
  }),
  mobileSessions: many(mobileSessions),
  mobileUserProgress: many(mobileUserProgress),
  userConversations: many(userConversations),
}));

export const mobileSessionsRelations = relations(mobileSessions, ({ one, many }) => ({
  user: one(authUsers, {
    fields: [mobileSessions.userId],
    references: [authUsers.id],
  }),
  userConversations: many(userConversations),
  mobileAnalytics: many(mobileAnalytics),
}));

export const mobileUserProgressRelations = relations(mobileUserProgress, ({ one }) => ({
  user: one(authUsers, {
    fields: [mobileUserProgress.userId],
    references: [authUsers.id],
  }),
  word: one(words, {
    fields: [mobileUserProgress.wordId],
    references: [words.id],
  }),
}));

export const userConversationsRelations = relations(userConversations, ({ one }) => ({
  user: one(authUsers, {
    fields: [userConversations.userId],
    references: [authUsers.id],
  }),
  conversation: one(conversations, {
    fields: [userConversations.conversationId],
    references: [conversations.id],
  }),
  session: one(mobileSessions, {
    fields: [userConversations.sessionId],
    references: [mobileSessions.id],
  }),
}));

// ==============================================
// TYPE EXPORTS
// ==============================================

export type Word = typeof words.$inferSelect;
export type NewWord = typeof words.$inferInsert;
export type WordMeaning = typeof wordMeanings.$inferSelect;
export type NewWordMeaning = typeof wordMeanings.$inferInsert;
export type Conversation = typeof conversations.$inferSelect;
export type NewConversation = typeof conversations.$inferInsert;
export type Collection = typeof collections.$inferSelect;
export type NewCollection = typeof collections.$inferInsert;
export type CollectionWord = typeof collectionWords.$inferSelect;
export type NewCollectionWord = typeof collectionWords.$inferInsert;
export type UserProfile = typeof userProfiles.$inferSelect;
export type NewUserProfile = typeof userProfiles.$inferInsert;
export type MobileSession = typeof mobileSessions.$inferSelect;
export type NewMobileSession = typeof mobileSessions.$inferInsert;
export type MobileUserProgress = typeof mobileUserProgress.$inferSelect;
export type NewMobileUserProgress = typeof mobileUserProgress.$inferInsert;
export type UserConversation = typeof userConversations.$inferSelect;
export type NewUserConversation = typeof userConversations.$inferInsert;
export type MobileAnalytics = typeof mobileAnalytics.$inferSelect;
export type NewMobileAnalytics = typeof mobileAnalytics.$inferInsert;