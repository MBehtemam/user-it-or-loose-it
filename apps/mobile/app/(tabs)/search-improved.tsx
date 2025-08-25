import React, { useState, useEffect } from 'react';
import { 
  View, 
  TextInput, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator, 
  RefreshControl,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
    
    await addToRecent(wordText, selectedDifficulty, results.length);
    
    if (wordId) {
      router.push(`/word/${wordId}` as any);
    } else {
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

  // Modern difficulty button component
  const renderDifficultyButton = (level: number | undefined, label: string, isSelected: boolean) => {
    const difficultyColor = level ? apiUtils.getDifficultyColor(level) : Colors[colorScheme ?? 'light'].tint;
    
    return (
      <TouchableOpacity
        key={level || 'all'}
        className={`px-6 py-3 rounded-2xl mr-3 border-2 ${
          isSelected 
            ? 'border-transparent' 
            : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600'
        }`}
        onPress={() => handleDifficultyChange(level)}
        activeOpacity={0.8}
        style={[
          {
            minHeight: 44,
            minWidth: level ? 110 : 100,
            justifyContent: 'center',
            alignItems: 'center',
          },
          isSelected && {
            backgroundColor: difficultyColor + '15',
            borderColor: difficultyColor,
          },
          Platform.OS === 'ios' && {
            shadowOffset: { width: 0, height: 2 },
            shadowRadius: 4,
            shadowOpacity: isSelected ? 0.15 : 0.08,
            shadowColor: isSelected ? difficultyColor : '#000',
          },
          Platform.OS === 'android' && {
            elevation: isSelected ? 4 : 2,
          }
        ]}
      >
        <View className="flex-row items-center">
          {level && isSelected && (
            <View 
              className="w-2 h-2 rounded-full mr-2"
              style={{ backgroundColor: difficultyColor }}
            />
          )}
          <ThemedText 
            className="font-bold"
            style={{ 
              fontSize: 15, 
              lineHeight: 18,
              color: isSelected ? difficultyColor : (colorScheme === 'dark' ? '#9CA3AF' : '#374151')
            }}
          >
            {label}
          </ThemedText>
        </View>
      </TouchableOpacity>
    );
  };

  // Modern search result card
  const renderSearchResult = ({ item }: { item: Word }) => (
    <TouchableOpacity 
      className="bg-white dark:bg-gray-800 mx-4 p-5 rounded-2xl mb-4 border border-gray-100 dark:border-gray-700"
      onPress={() => handleWordPress(item)}
      activeOpacity={0.92}
      style={[
        {
          minHeight: 100,
        },
        Platform.OS === 'ios' 
          ? { 
              shadowOffset: { width: 0, height: 2 }, 
              shadowRadius: 8, 
              shadowOpacity: 0.1,
              shadowColor: '#000',
            }
          : { elevation: 3 },
      ]}
    >
      <View className="flex-row justify-between items-start">
        <View className="flex-1 mr-3">
          <View className="flex-row items-center mb-2">
            <ThemedText 
              className="text-gray-900 dark:text-white mr-3"
              style={{ fontSize: 20, lineHeight: 28, fontWeight: '700' }}
            >
              {item.word}
            </ThemedText>
            {item.difficultyLevel && (
              <View 
                className="px-3 py-1.5 rounded-full"
                style={{ 
                  backgroundColor: apiUtils.getDifficultyColor(item.difficultyLevel) + '20',
                }}
              >
                <ThemedText 
                  className="font-bold"
                  style={{ 
                    color: apiUtils.getDifficultyColor(item.difficultyLevel),
                    fontSize: 11,
                    lineHeight: 14,
                  }}
                >
                  {apiUtils.formatDifficultyLevel(item.difficultyLevel).toUpperCase()}
                </ThemedText>
              </View>
            )}
          </View>
          
          {item.pronunciation && (
            <ThemedText 
              className="text-blue-600 dark:text-blue-400 font-semibold mb-2"
              style={{ fontSize: 14, lineHeight: 20 }}
            >
              /{item.pronunciation}/
            </ThemedText>
          )}
          
          {item.meaningsJson && item.meaningsJson[0] && (
            <ThemedText 
              className="text-gray-600 dark:text-gray-300" 
              numberOfLines={2}
              style={{ fontSize: 15, lineHeight: 22 }}
            >
              {item.meaningsJson[0].definition}
            </ThemedText>
          )}
        </View>
        
        <View className="bg-gray-50 dark:bg-gray-700 rounded-full p-3">
          <IconSymbol 
            name="chevron.right" 
            size={20} 
            color={Colors[colorScheme ?? 'light'].tabIconDefault} 
          />
        </View>
      </View>
    </TouchableOpacity>
  );

  // Modern recent search item
  const renderRecentSearch = ({ item }: { item: RecentSearch }) => (
    <TouchableOpacity 
      className="bg-white dark:bg-gray-800 mx-4 p-4 rounded-2xl mb-3 border border-gray-100 dark:border-gray-700"
      onPress={() => handleWordPress(item.word)}
      activeOpacity={0.92}
      style={[
        Platform.OS === 'ios' 
          ? { shadowOffset: { width: 0, height: 1 }, shadowRadius: 4, shadowOpacity: 0.08 }
          : { elevation: 2 },
      ]}
    >
      <View className="flex-row justify-between items-center">
        <View className="flex-row items-center flex-1">
          <View className="bg-gray-100 dark:bg-gray-700 rounded-full p-2.5 mr-4">
            <IconSymbol 
              name="clock" 
              size={16} 
              color={Colors[colorScheme ?? 'light'].tabIconDefault} 
            />
          </View>
          <View className="flex-1">
            <ThemedText 
              className="text-gray-900 dark:text-white font-semibold"
              style={{ fontSize: 16, lineHeight: 22 }}
            >
              {item.word}
            </ThemedText>
            <ThemedText 
              className="text-gray-500 dark:text-gray-400 mt-1"
              style={{ fontSize: 13, lineHeight: 18 }}
            >
              {new Date(item.timestamp).toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric' 
              })}
              {item.resultCount && ` • ${item.resultCount} results`}
            </ThemedText>
          </View>
        </View>
        <IconSymbol 
          name="arrow.up.left" 
          size={18} 
          color={Colors[colorScheme ?? 'light'].tint} 
        />
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
      <ThemedView className="flex-1">
        {/* Header */}
        <View className="px-4 pt-2 pb-4">
          <View className="flex-row justify-between items-center mb-6">
            <ThemedText 
              className="text-gray-900 dark:text-white font-black"
              style={{ fontSize: 32, lineHeight: 38 }}
            >
              Search Words
            </ThemedText>
            {error && (
              <TouchableOpacity onPress={clearError} className="p-2">
                <IconSymbol name="xmark.circle" size={24} color="red" />
              </TouchableOpacity>
            )}
          </View>
          
          {/* Modern Search Input */}
          <View className="relative mb-6">
            <TextInput
              className="bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 rounded-2xl px-6 py-4 pr-14 text-black dark:text-white"
              placeholder="Search English words..."
              placeholderTextColor={colorScheme === 'dark' ? '#9CA3AF' : '#6B7280'}
              value={query}
              onChangeText={setQuery}
              autoCapitalize="none"
              autoCorrect={false}
              clearButtonMode="while-editing"
              returnKeyType="search"
              onSubmitEditing={() => query.trim() && search(query.trim(), selectedDifficulty)}
              style={[
                {
                  fontSize: 17,
                  lineHeight: 24,
                  fontWeight: '500',
                  minHeight: 56,
                },
                Platform.OS === 'ios' && {
                  shadowOffset: { width: 0, height: 2 },
                  shadowRadius: 8,
                  shadowOpacity: 0.08,
                  shadowColor: '#000',
                },
                Platform.OS === 'android' && {
                  elevation: 2,
                }
              ]}
            />
            <View className="absolute right-5 top-4">
              {isLoading ? (
                <ActivityIndicator size="small" color={Colors[colorScheme ?? 'light'].tint} />
              ) : (
                <IconSymbol 
                  name="magnifyingglass" 
                  size={24} 
                  color={Colors[colorScheme ?? 'light'].tint}
                />
              )}
            </View>
          </View>

          {/* Modern Difficulty Selector */}
          <View className="mb-6">
            <ThemedText 
              className="mb-4 px-2 text-gray-800 dark:text-gray-200 font-bold"
              style={{ fontSize: 18, lineHeight: 24 }}
            >
              Filter by Level
            </ThemedText>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16 }}
            >
              <View className="flex-row">
                {renderDifficultyButton(undefined, 'All Levels', !selectedDifficulty)}
                {[1, 2, 3].map((level) =>
                  renderDifficultyButton(
                    level,
                    apiUtils.formatDifficultyLevel(level),
                    selectedDifficulty === level
                  )
                )}
              </View>
            </ScrollView>
          </View>
        </View>

        {/* Content */}
        <ScrollView 
          className="flex-1"
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={handleRefresh}
              tintColor={Colors[colorScheme ?? 'light'].tint}
            />
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 32 }}
        >
          {/* Search Results */}
          {results.length > 0 && (
            <View className="mb-8">
              <ThemedText 
                className="mb-4 px-4 text-gray-900 dark:text-white font-bold"
                style={{ fontSize: 22, lineHeight: 28 }}
              >
                Results {total > 0 && `(${total} found)`}
              </ThemedText>
              {results.map((item) => (
                <View key={item.id.toString()}>
                  {renderSearchResult({ item })}
                </View>
              ))}
              
              {hasMore && (
                <TouchableOpacity 
                  className="bg-blue-500 mx-4 py-4 px-8 rounded-2xl mt-4"
                  onPress={handleLoadMore}
                  disabled={isLoading}
                  activeOpacity={0.9}
                  style={[
                    {
                      minHeight: 56,
                      justifyContent: 'center',
                      alignItems: 'center',
                    },
                    Platform.OS === 'ios' && {
                      shadowOffset: { width: 0, height: 4 },
                      shadowRadius: 12,
                      shadowOpacity: 0.2,
                      shadowColor: '#3b82f6',
                    },
                    Platform.OS === 'android' && {
                      elevation: 4,
                    }
                  ]}
                >
                  <View className="flex-row items-center justify-center">
                    {isLoading ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <>
                        <ThemedText 
                          className="text-white font-bold mr-2"
                          style={{ fontSize: 16, lineHeight: 22 }}
                        >
                          Load More
                        </ThemedText>
                        <IconSymbol name="arrow.down" size={18} color="white" />
                      </>
                    )}
                  </View>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Recent Searches */}
          {!query && recentSearches.length > 0 && (
            <View className="mb-8">
              <View className="flex-row justify-between items-center mb-4 px-4">
                <ThemedText 
                  className="text-gray-900 dark:text-white font-bold"
                  style={{ fontSize: 22, lineHeight: 28 }}
                >
                  Recent Searches
                </ThemedText>
                <TouchableOpacity onPress={clearRecentSearches} activeOpacity={0.7}>
                  <ThemedText 
                    className="text-blue-500 font-semibold"
                    style={{ fontSize: 15 }}
                  >
                    Clear All
                  </ThemedText>
                </TouchableOpacity>
              </View>
              {recentSearches.map((item, index) => (
                <View key={`recent-${index}`}>
                  {renderRecentSearch({ item })}
                </View>
              ))}
            </View>
          )}

          {/* Empty State */}
          {!query && recentSearches.length === 0 && (
            <View className="items-center justify-center py-20 px-8">
              <View className="bg-blue-50 dark:bg-blue-900/20 rounded-full p-8 mb-6">
                <IconSymbol 
                  name="magnifyingglass" 
                  size={56} 
                  color={Colors[colorScheme ?? 'light'].tint} 
                />
              </View>
              <ThemedText 
                className="text-center text-gray-900 dark:text-white font-bold mb-3"
                style={{ fontSize: 24, lineHeight: 32 }}
              >
                Discover English Words
              </ThemedText>
              <ThemedText 
                className="text-center text-gray-600 dark:text-gray-400"
                style={{ fontSize: 16, lineHeight: 24 }}
              >
                Start typing to search for English words and learn through conversations
              </ThemedText>
            </View>
          )}

          {/* No Results State */}
          {query && results.length === 0 && !isLoading && (
            <View className="items-center justify-center py-20 px-8">
              <View className="bg-orange-50 dark:bg-orange-900/20 rounded-full p-8 mb-6">
                <IconSymbol 
                  name="questionmark.circle" 
                  size={56} 
                  color={Colors[colorScheme ?? 'light'].tabIconDefault} 
                />
              </View>
              <ThemedText 
                className="text-center text-gray-900 dark:text-white font-bold mb-3"
                style={{ fontSize: 24, lineHeight: 32 }}
              >
                No Results Found
              </ThemedText>
              <ThemedText 
                className="text-center text-gray-600 dark:text-gray-400 mb-2"
                style={{ fontSize: 16, lineHeight: 24 }}
              >
                No results found for "{query}"
              </ThemedText>
              <ThemedText 
                className="text-center text-gray-500 dark:text-gray-500"
                style={{ fontSize: 14, lineHeight: 20 }}
              >
                Try a different word or check your spelling
              </ThemedText>
            </View>
          )}
        </ScrollView>

        <Toast />
      </ThemedView>
    </SafeAreaView>
  );
}