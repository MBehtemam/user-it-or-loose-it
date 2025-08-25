// Custom hook for word search functionality
// English Learning Mobile App - Search Management

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { apiService, apiUtils } from '../services/api';
import { storageService } from '../services/storage';
import { Word, WordSearchResponse, APIError, RecentSearch } from '../types/api';

// Custom debounce implementation for React Native with stable references
function useDebounce<T extends (...args: any[]) => void>(
  callback: T,
  delay: number
): T & { cancel: () => void } {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const callbackRef = useRef(callback);

  // Update callback ref when callback changes
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const debouncedCallback = useMemo(() => {
    const fn = ((...args: Parameters<T>) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      timeoutRef.current = setTimeout(() => {
        callbackRef.current(...args);
      }, delay);
    }) as T;

    const cancel = () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };

    // Add cancel method to the debounced function
    (fn as T & { cancel: () => void }).cancel = cancel;

    return fn as T & { cancel: () => void };
  }, [delay]);

  return debouncedCallback;
}

export interface UseSearchOptions {
  debounceMs?: number;
  minQueryLength?: number;
  cacheResults?: boolean;
  includeOffline?: boolean;
}

export interface SearchState {
  query: string;
  results: Word[];
  isLoading: boolean;
  error: APIError | null;
  hasMore: boolean;
  total: number;
  recentSearches: RecentSearch[];
  suggestions: Word[];
}

export interface SearchActions {
  setQuery: (query: string) => void;
  search: (query: string, difficulty?: number) => Promise<void>;
  clearResults: () => void;
  clearError: () => void;
  loadMore: () => Promise<void>;
  addToRecent: (word: string, difficulty?: number, resultCount?: number) => Promise<void>;
  clearRecentSearches: () => Promise<void>;
  refreshRecentSearches: () => Promise<void>;
}

const DEFAULT_OPTIONS: Required<UseSearchOptions> = {
  debounceMs: 300,
  minQueryLength: 2,
  cacheResults: true,
  includeOffline: true,
};

export function useSearch(options: UseSearchOptions = {}): SearchState & SearchActions {
  const config = { ...DEFAULT_OPTIONS, ...options };
  
  const [state, setState] = useState<SearchState>({
    query: '',
    results: [],
    isLoading: false,
    error: null,
    hasMore: false,
    total: 0,
    recentSearches: [],
    suggestions: [],
  });

  const [currentOffset, setCurrentOffset] = useState(0);
  const [currentDifficulty, setCurrentDifficulty] = useState<number | undefined>();

  // Load recent searches on mount
  useEffect(() => {
    loadRecentSearches();
  }, []);

  const loadRecentSearches = async () => {
    try {
      const recentSearches = await storageService.getRecentSearches();
      setState(prev => ({ ...prev, recentSearches }));
    } catch (error) {
      console.error('Error loading recent searches:', error);
    }
  };

  // Search function with offline support
  const performSearch = async (
    query: string, 
    difficulty?: number, 
    offset: number = 0,
    appendResults: boolean = false
  ): Promise<void> => {
    if (!apiUtils.isValidSearchQuery(query)) {
      setState(prev => ({
        ...prev,
        error: {
          error: 'Invalid query',
          message: 'Search query must be between 2 and 50 characters',
        },
      }));
      return;
    }

    setState(prev => ({
      ...prev,
      isLoading: true,
      error: null,
    }));

    try {
      let searchResults: WordSearchResponse;
      let offlineResults: Word[] = [];

      // Try offline search first if enabled
      if (config.includeOffline) {
        offlineResults = await storageService.searchCachedWords(query);
      }

      try {
        // Attempt online search
        searchResults = await apiService.searchWords({
          q: query,
          difficulty,
          limit: 10,
          offset,
        });

        // Cache new results if enabled
        if (config.cacheResults) {
          for (const word of searchResults.words) {
            await storageService.cacheWord(word);
          }
        }
      } catch (apiError) {
        // Fall back to offline results if online search fails
        if (offlineResults.length > 0) {
          console.log('Using offline search results');
          searchResults = {
            words: offlineResults.slice(offset, offset + 10),
            total: offlineResults.length,
            hasMore: offset + 10 < offlineResults.length,
            query,
          };
        } else {
          throw apiError;
        }
      }

      setState(prev => ({
        ...prev,
        results: appendResults 
          ? [...prev.results, ...searchResults.words]
          : searchResults.words,
        total: searchResults.total,
        hasMore: searchResults.hasMore,
        isLoading: false,
        error: null,
      }));

      setCurrentOffset(offset + searchResults.words.length);

    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error as APIError,
      }));
    }
  };

  // Stable callback for search
  const searchCallback = useCallback((query: string, difficulty?: number) => {
    if (query.length >= config.minQueryLength) {
      setCurrentOffset(0);
      setCurrentDifficulty(difficulty);
      performSearch(query, difficulty, 0, false);
    }
  }, [config.minQueryLength]);

  // Debounced search function with stable reference
  const debouncedSearch = useDebounce(searchCallback, config.debounceMs);

  // Auto-search when query changes
  useEffect(() => {
    if (state.query.trim()) {
      debouncedSearch(state.query.trim(), currentDifficulty);
    } else {
      setState(prev => ({
        ...prev,
        results: [],
        error: null,
        hasMore: false,
        total: 0,
        suggestions: [],
      }));
    }

    return () => {
      debouncedSearch.cancel();
    };
  }, [state.query, currentDifficulty]); // Removed debouncedSearch from dependencies

  // Generate search suggestions
  useEffect(() => {
    if (state.query.length >= 1 && state.recentSearches.length > 0) {
      const suggestions = state.recentSearches
        .filter(search => 
          search.word.toLowerCase().includes(state.query.toLowerCase()) &&
          search.word.toLowerCase() !== state.query.toLowerCase()
        )
        .slice(0, 5)
        .map(search => ({
          id: -1,
          word: search.word,
          pronunciation: '',
          difficultyLevel: search.difficulty,
          isAdultContent: false,
          moderationStatus: 'approved',
          meaningsJson: [],
          downloadPriority: 0,
          createdAt: '',
          updatedAt: '',
        }));

      setState(prev => ({ ...prev, suggestions }));
    } else {
      setState(prev => ({ ...prev, suggestions: [] }));
    }
  }, [state.query, state.recentSearches]);

  // Actions
  const setQuery = useCallback((query: string) => {
    setState(prev => ({ ...prev, query }));
  }, []);

  const search = useCallback(async (query: string, difficulty?: number) => {
    setState(prev => ({ ...prev, query }));
    setCurrentOffset(0);
    setCurrentDifficulty(difficulty);
    await performSearch(query, difficulty, 0, false);
  }, []);

  const clearResults = useCallback(() => {
    setState(prev => ({
      ...prev,
      results: [],
      error: null,
      hasMore: false,
      total: 0,
      suggestions: [],
    }));
    setCurrentOffset(0);
  }, []);

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  const loadMore = useCallback(async () => {
    if (!state.hasMore || state.isLoading || !state.query.trim()) return;
    
    await performSearch(state.query.trim(), currentDifficulty, currentOffset, true);
  }, [state.hasMore, state.isLoading, state.query, currentDifficulty, currentOffset]);

  const addToRecent = useCallback(async (word: string, difficulty?: number, resultCount?: number) => {
    try {
      await storageService.addRecentSearch({
        word,
        difficulty,
        resultCount,
      });
      await loadRecentSearches();
    } catch (error) {
      console.error('Error adding to recent searches:', error);
    }
  }, []);

  const clearRecentSearches = useCallback(async () => {
    try {
      await storageService.clearRecentSearches();
      setState(prev => ({ ...prev, recentSearches: [] }));
    } catch (error) {
      console.error('Error clearing recent searches:', error);
    }
  }, []);

  const refreshRecentSearches = useCallback(async () => {
    await loadRecentSearches();
  }, []);

  return {
    // State
    ...state,
    // Actions
    setQuery,
    search,
    clearResults,
    clearError,
    loadMore,
    addToRecent,
    clearRecentSearches,
    refreshRecentSearches,
  };
}

// Utility hook for search suggestions
export function useSearchSuggestions(query: string, maxSuggestions: number = 5) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (query.length < 2) {
      setSuggestions([]);
      return;
    }

    setIsLoading(true);

    const loadSuggestions = async () => {
      try {
        // Get suggestions from cached words
        const cachedWords = await storageService.getCachedWords();
        const wordSuggestions = cachedWords
          .filter(word => 
            word.word.toLowerCase().startsWith(query.toLowerCase()) &&
            word.word.toLowerCase() !== query.toLowerCase()
          )
          .slice(0, maxSuggestions)
          .map(word => word.word);

        setSuggestions(wordSuggestions);
      } catch (error) {
        console.error('Error loading suggestions:', error);
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    };

    const timeoutId = setTimeout(loadSuggestions, 150); // Small delay for performance

    return () => clearTimeout(timeoutId);
  }, [query, maxSuggestions]);

  return { suggestions, isLoading };
}