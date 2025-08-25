// Storage Service for Offline Functionality
// English Learning Mobile App - Local Data Management

import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  RecentSearch, 
  UserProgress, 
  OfflineConversation,
  SyncQueueItem,
  Word,
  Conversation
} from '../types/api';

// Storage keys
const STORAGE_KEYS = {
  RECENT_SEARCHES: '@english_learning:recent_searches',
  USER_PROGRESS: '@english_learning:user_progress',
  OFFLINE_CONVERSATIONS: '@english_learning:offline_conversations',
  SYNC_QUEUE: '@english_learning:sync_queue',
  CACHED_WORDS: '@english_learning:cached_words',
  APP_SETTINGS: '@english_learning:settings',
  USER_PREFERENCES: '@english_learning:user_preferences',
} as const;

// Configuration
const MAX_RECENT_SEARCHES = 10;
const MAX_CACHED_CONVERSATIONS = 50;
const MAX_CACHED_WORDS = 1000;
const STORAGE_QUOTA_MB = 50; // 50MB limit for offline data

class StorageService {
  // Recent Searches Management
  async getRecentSearches(): Promise<RecentSearch[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.RECENT_SEARCHES);
      if (!data) return [];
      
      const searches: RecentSearch[] = JSON.parse(data);
      // Convert timestamp strings back to Date objects
      return searches.map(search => ({
        ...search,
        timestamp: new Date(search.timestamp),
      }));
    } catch (error) {
      console.error('Error getting recent searches:', error);
      return [];
    }
  }

  async addRecentSearch(search: Omit<RecentSearch, 'timestamp'>): Promise<void> {
    try {
      const existing = await this.getRecentSearches();
      
      // Remove existing search for the same word (to avoid duplicates)
      const filtered = existing.filter(s => 
        s.word.toLowerCase() !== search.word.toLowerCase()
      );
      
      // Add new search at the beginning
      const updated = [{
        ...search,
        timestamp: new Date(),
      }, ...filtered].slice(0, MAX_RECENT_SEARCHES);
      
      await AsyncStorage.setItem(
        STORAGE_KEYS.RECENT_SEARCHES, 
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error('Error adding recent search:', error);
    }
  }

  async clearRecentSearches(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.RECENT_SEARCHES);
    } catch (error) {
      console.error('Error clearing recent searches:', error);
    }
  }

  // User Progress Management
  async getUserProgress(wordId?: number): Promise<UserProgress[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.USER_PROGRESS);
      if (!data) return [];
      
      const allProgress: UserProgress[] = JSON.parse(data);
      
      // Convert timestamp strings back to Date objects
      const progressWithDates = allProgress.map(progress => ({
        ...progress,
        lastPracticedAt: new Date(progress.lastPracticedAt),
      }));
      
      if (wordId) {
        return progressWithDates.filter(p => p.wordId === wordId);
      }
      
      return progressWithDates;
    } catch (error) {
      console.error('Error getting user progress:', error);
      return [];
    }
  }

  async updateUserProgress(progress: UserProgress): Promise<void> {
    try {
      const existing = await this.getUserProgress();
      const filtered = existing.filter(p => p.wordId !== progress.wordId);
      
      const updated = [...filtered, {
        ...progress,
        lastPracticedAt: new Date(),
      }];
      
      await AsyncStorage.setItem(
        STORAGE_KEYS.USER_PROGRESS, 
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error('Error updating user progress:', error);
    }
  }

  // Offline Conversations Management
  async getOfflineConversations(): Promise<OfflineConversation[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.OFFLINE_CONVERSATIONS);
      if (!data) return [];
      
      const conversations: OfflineConversation[] = JSON.parse(data);
      return conversations.map(conv => ({
        ...conv,
        downloadedAt: new Date(conv.downloadedAt),
      }));
    } catch (error) {
      console.error('Error getting offline conversations:', error);
      return [];
    }
  }

  async downloadConversation(conversation: Conversation): Promise<void> {
    try {
      const existing = await this.getOfflineConversations();
      
      // Check if already downloaded
      const isDownloaded = existing.some(c => c.id === conversation.id);
      if (isDownloaded) {
        console.log('Conversation already downloaded:', conversation.id);
        return;
      }
      
      // Check storage quota
      const totalSize = existing.reduce((sum, c) => sum + c.sizeKb, 0);
      const newSize = conversation.downloadSizeKb || 0;
      
      if ((totalSize + newSize) / 1024 > STORAGE_QUOTA_MB) {
        throw new Error('Storage quota exceeded. Please remove some offline conversations.');
      }
      
      const offlineConversation: OfflineConversation = {
        id: conversation.id,
        conversationData: conversation.conversationData,
        downloadedAt: new Date(),
        sizeKb: conversation.downloadSizeKb || 0,
      };
      
      // Remove oldest if we exceed max count
      let updated = [...existing, offlineConversation];
      if (updated.length > MAX_CACHED_CONVERSATIONS) {
        updated.sort((a, b) => b.downloadedAt.getTime() - a.downloadedAt.getTime());
        updated = updated.slice(0, MAX_CACHED_CONVERSATIONS);
      }
      
      await AsyncStorage.setItem(
        STORAGE_KEYS.OFFLINE_CONVERSATIONS,
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error('Error downloading conversation:', error);
      throw error;
    }
  }

  async removeOfflineConversation(conversationId: string): Promise<void> {
    try {
      const existing = await this.getOfflineConversations();
      const filtered = existing.filter(c => c.id !== conversationId);
      
      await AsyncStorage.setItem(
        STORAGE_KEYS.OFFLINE_CONVERSATIONS,
        JSON.stringify(filtered)
      );
    } catch (error) {
      console.error('Error removing offline conversation:', error);
    }
  }

  async isConversationDownloaded(conversationId: string): Promise<boolean> {
    try {
      const offline = await this.getOfflineConversations();
      return offline.some(c => c.id === conversationId);
    } catch (error) {
      console.error('Error checking if conversation is downloaded:', error);
      return false;
    }
  }

  // Cached Words Management
  async getCachedWords(): Promise<Word[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.CACHED_WORDS);
      if (!data) return [];
      
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting cached words:', error);
      return [];
    }
  }

  async cacheWord(word: Word): Promise<void> {
    try {
      const existing = await this.getCachedWords();
      const filtered = existing.filter(w => w.id !== word.id);
      
      let updated = [word, ...filtered];
      
      // Remove oldest if we exceed max count
      if (updated.length > MAX_CACHED_WORDS) {
        updated = updated.slice(0, MAX_CACHED_WORDS);
      }
      
      await AsyncStorage.setItem(
        STORAGE_KEYS.CACHED_WORDS,
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error('Error caching word:', error);
    }
  }

  async searchCachedWords(query: string): Promise<Word[]> {
    try {
      const cached = await this.getCachedWords();
      const lowerQuery = query.toLowerCase();
      
      return cached.filter(word => 
        word.word.toLowerCase().includes(lowerQuery) ||
        word.meaningsJson.some(meaning => 
          meaning.definition.toLowerCase().includes(lowerQuery)
        )
      );
    } catch (error) {
      console.error('Error searching cached words:', error);
      return [];
    }
  }

  // Sync Queue Management
  async getSyncQueue(): Promise<SyncQueueItem[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.SYNC_QUEUE);
      if (!data) return [];
      
      const queue: SyncQueueItem[] = JSON.parse(data);
      return queue.map(item => ({
        ...item,
        timestamp: new Date(item.timestamp),
      }));
    } catch (error) {
      console.error('Error getting sync queue:', error);
      return [];
    }
  }

  async addToSyncQueue(item: Omit<SyncQueueItem, 'id' | 'timestamp' | 'retries'>): Promise<void> {
    try {
      const queue = await this.getSyncQueue();
      
      const syncItem: SyncQueueItem = {
        ...item,
        id: `sync_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date(),
        retries: 0,
      };
      
      await AsyncStorage.setItem(
        STORAGE_KEYS.SYNC_QUEUE,
        JSON.stringify([...queue, syncItem])
      );
    } catch (error) {
      console.error('Error adding to sync queue:', error);
    }
  }

  async removeFromSyncQueue(itemId: string): Promise<void> {
    try {
      const queue = await this.getSyncQueue();
      const filtered = queue.filter(item => item.id !== itemId);
      
      await AsyncStorage.setItem(
        STORAGE_KEYS.SYNC_QUEUE,
        JSON.stringify(filtered)
      );
    } catch (error) {
      console.error('Error removing from sync queue:', error);
    }
  }

  async incrementSyncRetries(itemId: string): Promise<void> {
    try {
      const queue = await this.getSyncQueue();
      const updated = queue.map(item => 
        item.id === itemId 
          ? { ...item, retries: item.retries + 1 }
          : item
      );
      
      await AsyncStorage.setItem(
        STORAGE_KEYS.SYNC_QUEUE,
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error('Error incrementing sync retries:', error);
    }
  }

  // App Settings Management
  async getAppSettings(): Promise<Record<string, any>> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.APP_SETTINGS);
      return data ? JSON.parse(data) : {};
    } catch (error) {
      console.error('Error getting app settings:', error);
      return {};
    }
  }

  async updateAppSetting(key: string, value: any): Promise<void> {
    try {
      const settings = await this.getAppSettings();
      settings[key] = value;
      
      await AsyncStorage.setItem(
        STORAGE_KEYS.APP_SETTINGS,
        JSON.stringify(settings)
      );
    } catch (error) {
      console.error('Error updating app setting:', error);
    }
  }

  // Storage Management Utilities
  async getStorageInfo(): Promise<{
    totalSizeKb: number;
    conversationsSizeKb: number;
    wordsCacheCount: number;
    syncQueueLength: number;
  }> {
    try {
      const [conversations, words, queue] = await Promise.all([
        this.getOfflineConversations(),
        this.getCachedWords(),
        this.getSyncQueue(),
      ]);
      
      const conversationsSizeKb = conversations.reduce((sum, c) => sum + c.sizeKb, 0);
      const wordsSize = JSON.stringify(words).length / 1024; // Approximate size in KB
      
      return {
        totalSizeKb: conversationsSizeKb + wordsSize,
        conversationsSizeKb,
        wordsCacheCount: words.length,
        syncQueueLength: queue.length,
      };
    } catch (error) {
      console.error('Error getting storage info:', error);
      return {
        totalSizeKb: 0,
        conversationsSizeKb: 0,
        wordsCacheCount: 0,
        syncQueueLength: 0,
      };
    }
  }

  async clearAllData(): Promise<void> {
    try {
      const keys = Object.values(STORAGE_KEYS);
      await AsyncStorage.multiRemove(keys);
    } catch (error) {
      console.error('Error clearing all data:', error);
    }
  }

  async clearCache(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.CACHED_WORDS,
        STORAGE_KEYS.OFFLINE_CONVERSATIONS,
      ]);
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }
}

// Export singleton instance
export const storageService = new StorageService();

// Export class for testing
export { StorageService };