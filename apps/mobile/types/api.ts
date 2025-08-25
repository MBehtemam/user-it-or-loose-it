// TypeScript interfaces for API integration
// English Learning App - Mobile Types

export interface Word {
  id: number;
  word: string;
  pronunciation?: string;
  difficultyLevel?: number;
  isAdultContent: boolean;
  moderationStatus: string;
  meaningsJson: WordMeaning[];
  downloadPriority: number;
  createdAt: string;
  updatedAt: string;
}

export interface WordMeaning {
  partOfSpeech?: string;
  definition: string;
  exampleSentence?: string;
  contextTags?: string[];
}

export interface WordSearchResponse {
  words: Word[];
  total: number;
  hasMore: boolean;
  query: string;
}

export interface WordSearchParams {
  q: string;
  difficulty?: number;
  limit?: number;
  offset?: number;
}

export interface ConversationExchange {
  id: number;
  speaker: string;
  text: string;
  highlighted_words: string[];
  mobile_display?: {
    bubble_style: 'left' | 'right';
    emphasis?: string[];
  };
}

export interface ConversationData {
  title: string;
  scenario: string;
  participants: string[];
  exchanges: ConversationExchange[];
  vocabulary_notes: Record<string, {
    definition: string;
    mobile_pronunciation?: string;
    usage_tip?: string;
  }>;
  estimated_duration_seconds: number;
  difficulty_level: number;
}

export interface Conversation {
  id: string;
  wordIds: number[];
  difficultyLevel: number;
  conversationData: ConversationData;
  generationPrompt?: string;
  aiModelUsed: string;
  generationCost?: string;
  estimatedDurationSeconds?: number;
  audioAvailable: boolean;
  downloadSizeKb?: number;
  mobileOptimized: boolean;
  cacheHitCount: number;
  lastAccessedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationGenerateRequest {
  wordIds: number[];
  difficultyLevel: 1 | 2 | 3;
  scenario?: string;
  userPreferences?: {
    conversationLength: 'short' | 'medium' | 'long';
    focusAreas: ('pronunciation' | 'grammar' | 'vocabulary' | 'fluency')[];
  };
}

export interface Collection {
  id: number;
  name: string;
  description?: string;
  category?: string;
  isPublic: boolean;
  isFeatured: boolean;
  iconEmoji?: string;
  colorTheme?: string;
  wordCount: number;
}

export interface CollectionsResponse {
  collections: Collection[];
}

export interface CollectionWordsResponse {
  collection: Collection & { wordCount: number };
  words: Word[];
}

export interface AIStatusResponse {
  status: 'connected' | 'disconnected' | 'error';
  model?: string;
  baseUrl?: string;
  timestamp: string;
  error?: string;
}

export interface HealthCheckResponse {
  status: string;
  timestamp: string;
  database: boolean;
}

// Local storage types for offline functionality
export interface RecentSearch {
  word: string;
  timestamp: Date;
  difficulty?: number;
  resultCount?: number;
}

export interface UserProgress {
  wordId: number;
  word: string;
  masteryLevel: number;
  timeSpentSeconds: number;
  lastPracticedAt: Date;
  streakDays: number;
}

export interface OfflineConversation {
  id: string;
  conversationData: ConversationData;
  downloadedAt: Date;
  sizeKb: number;
}

// API Error handling
export interface APIError {
  error: string;
  message?: string;
  details?: string[];
  statusCode?: number;
}

// Network and sync status
export type NetworkStatus = 'online' | 'offline' | 'syncing';
export type SyncStatus = 'synced' | 'pending' | 'conflict' | 'error';

export interface SyncQueueItem {
  id: string;
  type: 'progress' | 'analytics' | 'user_data';
  data: Record<string, any>;
  timestamp: Date;
  retries: number;
}