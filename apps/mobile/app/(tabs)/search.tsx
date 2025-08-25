import React, { useState, useEffect } from 'react';
import { 
  View, 
  TextInput, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator, 
  FlatList,
  RefreshControl 
} from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Colors } from '@/constants/Colors';
import { useSearch } from '@/hooks/useSearch';
import { apiUtils } from '@/services/api';
import { Word, RecentSearch } from '@/types/api';
import Toast from 'react-native-toast-message';

export default function SearchScreen() {
  const colorScheme = useColorScheme();
  const [selectedDifficulty, setSelectedDifficulty] = useState<number | undefined>();
  const [refreshing, setRefreshing] = useState(false);

  const {
    query,
    results,
    isLoading,
    error,
    hasMore,
    total,
    recentSearches,
    suggestions,
    setQuery,
    search,
    clearError,
    loadMore,
    addToRecent,
    clearRecentSearches,
    refreshRecentSearches,
  } = useSearch({
    debounceMs: 300,
    minQueryLength: 2,
    cacheResults: true,
    includeOffline: true,
  });

  useEffect(() => {
    if (error) {
      Toast.show({
        type: 'error',
        text1: 'Search Error',
        text2: error.message || 'Unable to search words',
        position: 'top',
      });
    }
  }, [error]);

  const handleWordPress = async (word: Word | string) => {
    const wordText = typeof word === 'string' ? word : word.word;
    const wordId = typeof word === 'object' ? word.id : undefined;
    
    // Add to recent searches
    await addToRecent(wordText, selectedDifficulty, results.length);
    
    // Navigate to word detail
    if (wordId) {
      router.push(`/word/${wordId}` as any);
    } else {
      // Search for the word first to get its ID
      await search(wordText, selectedDifficulty);
    }
  };

  const handleSuggestionPress = async (suggestion: Word) => {
    setQuery(suggestion.word);
    await search(suggestion.word, selectedDifficulty);
  };

  const handleDifficultyChange = (difficulty?: number) => {
    setSelectedDifficulty(difficulty);
    if (query.trim()) {
      search(query.trim(), difficulty);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshRecentSearches();
    if (query.trim()) {
      await search(query.trim(), selectedDifficulty);
    }
    setRefreshing(false);
  };

  const handleLoadMore = () => {
    if (!isLoading && hasMore) {
      loadMore();
    }
  };

  const renderSearchResult = ({ item }: { item: Word }) => (
    <TouchableOpacity 
      className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm mb-3"
      onPress={() => handleWordPress(item)}
      activeOpacity={0.7}
    >
      <View className="flex-row justify-between items-start">
        <View className="flex-1">
          <View className="flex-row items-center mb-2">
            <ThemedText type="defaultSemiBold" className="text-lg">
              {item.word}
            </ThemedText>
            {item.difficultyLevel && (
              <View 
                className="ml-2 px-2 py-1 rounded-full"
                style={{ 
                  backgroundColor: apiUtils.getDifficultyColor(item.difficultyLevel) + '20' 
                }}
              >
                <ThemedText 
                  className="text-xs font-medium"
                  style={{ 
                    color: apiUtils.getDifficultyColor(item.difficultyLevel) 
                  }}
                >
                  {apiUtils.formatDifficultyLevel(item.difficultyLevel)}
                </ThemedText>
              </View>
            )}
          </View>
          
          {item.pronunciation && (
            <ThemedText className="text-gray-600 dark:text-gray-400 text-sm mb-1">
              {item.pronunciation}
            </ThemedText>
          )}
          
          {item.meaningsJson && item.meaningsJson[0] && (
            <ThemedText className="text-gray-700 dark:text-gray-300 text-sm" numberOfLines={2}>
              {item.meaningsJson[0].definition}
            </ThemedText>
          )}
        </View>
        
        <IconSymbol 
          name="chevron.right" 
          size={16} 
          color={Colors[colorScheme ?? 'light'].tabIconDefault} 
        />
      </View>
    </TouchableOpacity>
  );

  const renderRecentSearch = ({ item }: { item: RecentSearch }) => (
    <TouchableOpacity 
      className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg mb-2"
      onPress={() => handleWordPress(item.word)}
      activeOpacity={0.7}
    >
      <View className="flex-row justify-between items-center">
        <View>
          <ThemedText type="defaultSemiBold">{item.word}</ThemedText>
          <ThemedText className="text-gray-600 dark:text-gray-400 text-xs mt-1">
            {new Date(item.timestamp).toLocaleDateString()}
            {item.resultCount && ` • ${item.resultCount} results`}
          </ThemedText>
        </View>
        <IconSymbol 
          name="clock" 
          size={14} 
          color={Colors[colorScheme ?? 'light'].tabIconDefault} 
        />
      </View>
    </TouchableOpacity>
  );

  const renderSuggestion = ({ item }: { item: Word }) => (
    <TouchableOpacity 
      className="bg-blue-50 dark:bg-blue-900 p-2 rounded-md mb-1"
      onPress={() => handleSuggestionPress(item)}
      activeOpacity={0.7}
    >
      <ThemedText className="text-blue-700 dark:text-blue-300">
        {item.word}
      </ThemedText>
    </TouchableOpacity>
  );

  const DifficultySelector = () => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
      <View className="flex-row space-x-2 px-1">
        <TouchableOpacity
          className={`px-4 py-2 rounded-full ${!selectedDifficulty ? 'bg-blue-500' : 'bg-gray-200 dark:bg-gray-700'}`}
          onPress={() => handleDifficultyChange(undefined)}
        >
          <ThemedText 
            className={`text-sm font-medium ${!selectedDifficulty ? 'text-white' : 'text-gray-600 dark:text-gray-400'}`}
          >
            All Levels
          </ThemedText>
        </TouchableOpacity>
        
        {[1, 2, 3].map((level) => (
          <TouchableOpacity
            key={level}
            className={`px-4 py-2 rounded-full ${selectedDifficulty === level ? 'bg-blue-500' : 'bg-gray-200 dark:bg-gray-700'}`}
            onPress={() => handleDifficultyChange(level)}
          >
            <ThemedText 
              className={`text-sm font-medium ${selectedDifficulty === level ? 'text-white' : 'text-gray-600 dark:text-gray-400'}`}
            >
              {apiUtils.formatDifficultyLevel(level)}
            </ThemedText>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );

  return (
    <ThemedView className="flex-1">
      <View className="px-4 pt-12 pb-4">
        <View className="flex-row justify-between items-center mb-6">
          <ThemedText type="title">Search Words</ThemedText>
          {error && (
            <TouchableOpacity onPress={clearError}>
              <IconSymbol name="xmark.circle" size={20} color="red" />
            </TouchableOpacity>
          )}
        </View>
        
        {/* Search Input */}
        <View className="relative mb-4">
          <TextInput
            className="bg-gray-100 dark:bg-gray-800 rounded-lg px-4 py-3 pr-12 text-base text-black dark:text-white"
            placeholder="Search for English words..."
            placeholderTextColor={Colors[colorScheme ?? 'light'].tabIconDefault}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
          <View className="absolute right-3 top-3">
            {isLoading ? (
              <ActivityIndicator size="small" color={Colors[colorScheme ?? 'light'].tint} />
            ) : (
              <IconSymbol 
                name="magnifyingglass" 
                size={20} 
                color={Colors[colorScheme ?? 'light'].tabIconDefault} 
              />
            )}
          </View>
        </View>

        {/* Suggestions */}
        {suggestions.length > 0 && (
          <View className="mb-4">
            <ThemedText type="subtitle" className="mb-2">Suggestions</ThemedText>
            <FlatList
              data={suggestions}
              renderItem={renderSuggestion}
              keyExtractor={(_item, index) => `suggestion-${index}`}
              showsVerticalScrollIndicator={false}
            />
          </View>
        )}

        {/* Difficulty Filter */}
        <DifficultySelector />
      </View>

      {/* Content */}
      <ScrollView 
        className="flex-1 px-4"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Search Results */}
        {results.length > 0 && (
          <View className="mb-6">
            <ThemedText type="subtitle" className="mb-4">
              Search Results {total > 0 && `(${total} found)`}
            </ThemedText>
            <FlatList
              data={results}
              renderItem={renderSearchResult}
              keyExtractor={(item) => item.id.toString()}
              showsVerticalScrollIndicator={false}
              onEndReached={handleLoadMore}
              onEndReachedThreshold={0.1}
              ListFooterComponent={
                isLoading ? (
                  <View className="py-4">
                    <ActivityIndicator size="small" color={Colors[colorScheme ?? 'light'].tint} />
                  </View>
                ) : null
              }
            />
          </View>
        )}

        {/* Recent Searches */}
        {!query && recentSearches.length > 0 && (
          <View className="mb-6">
            <View className="flex-row justify-between items-center mb-4">
              <ThemedText type="subtitle">Recent Searches</ThemedText>
              <TouchableOpacity onPress={clearRecentSearches}>
                <ThemedText className="text-blue-500 text-sm">Clear All</ThemedText>
              </TouchableOpacity>
            </View>
            <FlatList
              data={recentSearches}
              renderItem={renderRecentSearch}
              keyExtractor={(_item, index) => `recent-${index}`}
              showsVerticalScrollIndicator={false}
            />
          </View>
        )}

        {/* Empty States */}
        {!query && recentSearches.length === 0 && (
          <View className="items-center justify-center py-12">
            <IconSymbol 
              name="magnifyingglass" 
              size={48} 
              color={Colors[colorScheme ?? 'light'].tabIconDefault} 
            />
            <ThemedText className="text-center text-gray-600 dark:text-gray-400 mt-4">
              Start typing to search for English words
            </ThemedText>
          </View>
        )}

        {query && results.length === 0 && !isLoading && (
          <View className="items-center justify-center py-12">
            <IconSymbol 
              name="questionmark.circle" 
              size={48} 
              color={Colors[colorScheme ?? 'light'].tabIconDefault} 
            />
            <ThemedText className="text-center text-gray-600 dark:text-gray-400 mt-4">
              No results found for &quot;{query}&quot;
            </ThemedText>
            <ThemedText className="text-center text-gray-500 dark:text-gray-500 mt-2 text-sm">
              Try a different word or check your spelling
            </ThemedText>
          </View>
        )}
      </ScrollView>

      <Toast />
    </ThemedView>
  );
}