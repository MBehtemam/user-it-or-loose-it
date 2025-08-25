// API Service Layer for English Learning Mobile App
// Handles all API communications with the backend

import { 
  Word, 
  WordSearchResponse, 
  WordSearchParams,
  Conversation,
  ConversationGenerateRequest,
  Collection,
  CollectionsResponse,
  CollectionWordsResponse,
  AIStatusResponse,
  HealthCheckResponse,
  APIError 
} from '../types/api';

// API Configuration  
const API_BASE_URL = __DEV__ ? 'http://192.168.1.193:3000' : 'https://your-production-api.com';
const API_TIMEOUT = 10000; // 10 seconds
const RETRY_ATTEMPTS = 3;
const RETRY_DELAY = 1000; // 1 second

// Network utilities
async function fetchWithTimeout(url: string, options: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT);
  
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

async function retryFetch(url: string, options: RequestInit = {}, attempts = RETRY_ATTEMPTS): Promise<Response> {
  try {
    const response = await fetchWithTimeout(url, options);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    return response;
  } catch (error) {
    if (attempts > 1) {
      console.warn(`API request failed, retrying... (${RETRY_ATTEMPTS - attempts + 1}/${RETRY_ATTEMPTS})`);
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
      return retryFetch(url, options, attempts - 1);
    }
    throw error;
  }
}

class APIService {
  private baseURL: string;

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL;
  }

  // Health check
  async checkHealth(): Promise<HealthCheckResponse> {
    try {
      const response = await retryFetch(`${this.baseURL}/health`);
      return await response.json();
    } catch (error) {
      console.error('Health check failed:', error);
      throw this.handleError(error);
    }
  }

  // AI Status check
  async checkAIStatus(): Promise<AIStatusResponse> {
    try {
      const response = await retryFetch(`${this.baseURL}/api/conversations/ai-status`);
      return await response.json();
    } catch (error) {
      console.error('AI status check failed:', error);
      throw this.handleError(error);
    }
  }

  // Word Search
  async searchWords(params: WordSearchParams): Promise<WordSearchResponse> {
    try {
      const queryParams = new URLSearchParams({
        q: params.q,
        ...(params.difficulty && { difficulty: params.difficulty.toString() }),
        ...(params.limit && { limit: params.limit.toString() }),
        ...(params.offset && { offset: params.offset.toString() }),
      });

      const response = await retryFetch(`${this.baseURL}/api/words/search?${queryParams}`);
      const data = await response.json();
      
      // Validate response structure
      if (!data.words || !Array.isArray(data.words)) {
        throw new Error('Invalid search response format');
      }
      
      return data;
    } catch (error) {
      console.error('Word search failed:', error);
      throw this.handleError(error);
    }
  }

  // Get word by ID
  async getWord(id: number): Promise<Word> {
    try {
      const response = await retryFetch(`${this.baseURL}/api/words/${id}`);
      return await response.json();
    } catch (error) {
      console.error(`Get word ${id} failed:`, error);
      throw this.handleError(error);
    }
  }

  // Generate conversation
  async generateConversation(request: ConversationGenerateRequest): Promise<Conversation> {
    try {
      const response = await retryFetch(`${this.baseURL}/api/conversations/generate`, {
        method: 'POST',
        body: JSON.stringify(request),
      });
      
      return await response.json();
    } catch (error) {
      console.error('Conversation generation failed:', error);
      throw this.handleError(error);
    }
  }

  // Get conversation by ID
  async getConversation(id: string): Promise<Conversation> {
    try {
      const response = await retryFetch(`${this.baseURL}/api/conversations/${id}`);
      return await response.json();
    } catch (error) {
      console.error(`Get conversation ${id} failed:`, error);
      throw this.handleError(error);
    }
  }

  // List conversations
  async getConversations(limit = 20, offset = 0, difficultyLevel?: number): Promise<{
    conversations: Conversation[];
    total: number;
    hasMore: boolean;
  }> {
    try {
      const queryParams = new URLSearchParams({
        limit: limit.toString(),
        offset: offset.toString(),
        ...(difficultyLevel && { difficultyLevel: difficultyLevel.toString() }),
      });

      const response = await retryFetch(`${this.baseURL}/api/conversations?${queryParams}`);
      return await response.json();
    } catch (error) {
      console.error('Get conversations failed:', error);
      throw this.handleError(error);
    }
  }

  // Get collections
  async getCollections(): Promise<CollectionsResponse> {
    try {
      const response = await retryFetch(`${this.baseURL}/api/words/collections`);
      return await response.json();
    } catch (error) {
      console.error('Get collections failed:', error);
      throw this.handleError(error);
    }
  }

  // Get collection words
  async getCollectionWords(collectionId: number): Promise<CollectionWordsResponse> {
    try {
      const response = await retryFetch(`${this.baseURL}/api/words/collections/${collectionId}/words`);
      return await response.json();
    } catch (error) {
      console.error(`Get collection ${collectionId} words failed:`, error);
      throw this.handleError(error);
    }
  }

  // Error handling
  private handleError(error: any): APIError {
    if (error.name === 'AbortError') {
      return {
        error: 'Request timeout',
        message: 'The request took too long to complete. Please check your internet connection.',
        statusCode: 408,
      };
    }

    if (error.message?.includes('fetch')) {
      return {
        error: 'Network error',
        message: 'Unable to connect to the server. Please check your internet connection.',
        statusCode: 0,
      };
    }

    if (error.message?.includes('HTTP')) {
      const statusMatch = error.message.match(/HTTP (\d+)/);
      const statusCode = statusMatch ? parseInt(statusMatch[1]) : 500;
      
      return {
        error: 'Server error',
        message: this.getStatusMessage(statusCode),
        statusCode,
      };
    }

    return {
      error: 'Unknown error',
      message: error.message || 'An unexpected error occurred',
      statusCode: 500,
    };
  }

  private getStatusMessage(statusCode: number): string {
    const messages: Record<number, string> = {
      400: 'Bad request. Please check your input.',
      401: 'Authentication required.',
      403: 'Access denied.',
      404: 'Resource not found.',
      429: 'Too many requests. Please try again later.',
      500: 'Internal server error. Please try again later.',
      502: 'Server temporarily unavailable.',
      503: 'Service unavailable. Please try again later.',
    };

    return messages[statusCode] || `Server error (${statusCode})`;
  }

  // Utility methods for connection testing
  async testConnection(): Promise<boolean> {
    try {
      await this.checkHealth();
      return true;
    } catch {
      return false;
    }
  }

  async testAIConnection(): Promise<boolean> {
    try {
      const status = await this.checkAIStatus();
      return status.status === 'connected';
    } catch {
      return false;
    }
  }
}

// Export singleton instance
export const apiService = new APIService();

// Export class for testing or multiple instances
export { APIService };

// Utility functions for common operations
export const apiUtils = {
  // Format difficulty level for display
  formatDifficultyLevel(level: number): string {
    const levels = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' };
    return levels[level as keyof typeof levels] || 'Unknown';
  },

  // Check if word search query is valid
  isValidSearchQuery(query: string): boolean {
    return query.trim().length >= 2 && query.trim().length <= 50;
  },

  // Format conversation duration
  formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    
    if (minutes === 0) {
      return `${remainingSeconds}s`;
    }
    
    return remainingSeconds === 0 ? `${minutes}m` : `${minutes}m ${remainingSeconds}s`;
  },

  // Get difficulty color for UI
  getDifficultyColor(level: number): string {
    const colors = {
      1: '#10B981', // green
      2: '#F59E0B', // amber  
      3: '#EF4444', // red
    };
    return colors[level as keyof typeof colors] || '#6B7280';
  },
};