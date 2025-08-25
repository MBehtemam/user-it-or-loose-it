import { ScrollView, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Colors } from '@/constants/Colors';

export default function CollectionsScreen() {
  const colorScheme = useColorScheme();

  const collections = [
    { id: 1, name: 'Business English', wordCount: 45, progress: 78, color: 'bg-blue-500' },
    { id: 2, name: 'Travel Vocabulary', wordCount: 32, progress: 45, color: 'bg-green-500' },
    { id: 3, name: 'Daily Conversations', wordCount: 28, progress: 92, color: 'bg-purple-500' },
    { id: 4, name: 'Academic Writing', wordCount: 67, progress: 23, color: 'bg-orange-500' },
  ];

  return (
    <ThemedView className="flex-1">
      <View className="px-4 pt-12 pb-4">
        <View className="flex-row justify-between items-center mb-6">
          <ThemedText type="title">Collections</ThemedText>
          <TouchableOpacity className="bg-blue-500 px-4 py-2 rounded-lg">
            <ThemedText className="text-white font-semibold">+ New</ThemedText>
          </TouchableOpacity>
        </View>
        <ThemedText className="text-gray-600 dark:text-gray-400 mb-6">
          Organize your vocabulary by topics and themes
        </ThemedText>
      </View>

      <ScrollView className="flex-1 px-4">
        <View className="space-y-4">
          {collections.map((collection) => (
            <TouchableOpacity key={collection.id} className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
              <View className="flex-row items-start justify-between mb-3">
                <View className="flex-1">
                  <View className="flex-row items-center mb-2">
                    <View className={`w-4 h-4 rounded ${collection.color} mr-3`} />
                    <ThemedText type="defaultSemiBold">{collection.name}</ThemedText>
                  </View>
                  <ThemedText className="text-gray-600 dark:text-gray-400 text-sm">
                    {collection.wordCount} words
                  </ThemedText>
                </View>
                <IconSymbol name="chevron.right" size={16} color={Colors[colorScheme ?? 'light'].tabIconDefault} />
              </View>
              
              <View className="mt-3">
                <View className="flex-row justify-between items-center mb-2">
                  <ThemedText className="text-sm text-gray-600 dark:text-gray-400">Progress</ThemedText>
                  <ThemedText className="text-sm font-semibold">{collection.progress}%</ThemedText>
                </View>
                <View className="bg-gray-200 dark:bg-gray-700 h-2 rounded-full">
                  <View 
                    className="bg-blue-500 h-2 rounded-full" 
                    style={{ width: `${collection.progress}%` }}
                  />
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity className="bg-gray-100 dark:bg-gray-800 p-6 rounded-lg mt-4 border-2 border-dashed border-gray-300 dark:border-gray-600">
          <View className="items-center">
            <IconSymbol name="plus.circle" size={32} color={Colors[colorScheme ?? 'light'].tabIconDefault} />
            <ThemedText className="text-gray-600 dark:text-gray-400 mt-2">Create New Collection</ThemedText>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </ThemedView>
  );
}