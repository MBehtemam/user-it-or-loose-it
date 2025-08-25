import { View, ScrollView, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Colors } from '@/constants/Colors';

export default function WordDetailScreen() {
  const { id: _id } = useLocalSearchParams();
  const router = useRouter();
  const colorScheme = useColorScheme();

  // Placeholder word data - in real app this would be fetched based on id
  const word = {
    word: 'Adventure',
    pronunciation: '/ədˈven.tʃər/',
    partOfSpeech: 'noun',
    definition: 'An unusual, exciting, and possibly dangerous activity, trip, or experience',
    examples: [
      'Going skydiving was quite an adventure.',
      'She loves reading adventure stories.',
      'The children were excited about their camping adventure.'
    ],
    synonyms: ['journey', 'expedition', 'quest', 'voyage'],
    difficulty: 'Intermediate',
    frequency: 'Common'
  };

  return (
    <ThemedView className="flex-1">
      {/* Header */}
      <View className="px-4 pt-12 pb-4 flex-row items-center">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <IconSymbol name="chevron.left" size={24} color={Colors[colorScheme ?? 'light'].text} />
        </TouchableOpacity>
        <ThemedText type="title" className="flex-1">Word Details</ThemedText>
        <TouchableOpacity>
          <IconSymbol name="heart" size={24} color={Colors[colorScheme ?? 'light'].tabIconDefault} />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 px-4">
        {/* Word Card */}
        <View className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm mb-6">
          <View className="items-center mb-4">
            <ThemedText type="title" className="text-3xl mb-2">{word.word}</ThemedText>
            <ThemedText className="text-gray-600 dark:text-gray-400 text-lg mb-2">{word.pronunciation}</ThemedText>
            <View className="bg-blue-100 dark:bg-blue-900 px-3 py-1 rounded-full">
              <ThemedText className="text-blue-800 dark:text-blue-200 text-sm font-semibold">{word.partOfSpeech}</ThemedText>
            </View>
          </View>

          <TouchableOpacity className="flex-row items-center justify-center bg-blue-500 py-3 rounded-lg mb-4">
            <IconSymbol name="speaker.wave.2.fill" size={20} color="white" />
            <ThemedText className="text-white font-semibold ml-2">Listen</ThemedText>
          </TouchableOpacity>

          <View className="flex-row justify-around">
            <View className="items-center">
              <ThemedText className="text-gray-600 dark:text-gray-400 text-sm">Difficulty</ThemedText>
              <ThemedText className="font-semibold">{word.difficulty}</ThemedText>
            </View>
            <View className="items-center">
              <ThemedText className="text-gray-600 dark:text-gray-400 text-sm">Frequency</ThemedText>
              <ThemedText className="font-semibold">{word.frequency}</ThemedText>
            </View>
          </View>
        </View>

        {/* Definition */}
        <View className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm mb-6">
          <ThemedText type="subtitle" className="mb-3">Definition</ThemedText>
          <ThemedText className="text-gray-800 dark:text-gray-200 leading-6">{word.definition}</ThemedText>
        </View>

        {/* Examples */}
        <View className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm mb-6">
          <ThemedText type="subtitle" className="mb-3">Examples</ThemedText>
          <View className="space-y-3">
            {word.examples.map((example, index) => (
              <View key={index} className="flex-row">
                <View className="bg-blue-500 w-2 h-2 rounded-full mt-2 mr-3" />
                <ThemedText className="flex-1 text-gray-800 dark:text-gray-200">{example}</ThemedText>
              </View>
            ))}
          </View>
        </View>

        {/* Synonyms */}
        <View className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm mb-6">
          <ThemedText type="subtitle" className="mb-3">Synonyms</ThemedText>
          <View className="flex-row flex-wrap gap-2">
            {word.synonyms.map((synonym, index) => (
              <TouchableOpacity key={index} className="bg-gray-100 dark:bg-gray-700 px-3 py-2 rounded-lg">
                <ThemedText className="text-gray-800 dark:text-gray-200">{synonym}</ThemedText>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Action Buttons */}
        <View className="space-y-3 mb-8">
          <TouchableOpacity className="bg-green-500 py-4 rounded-lg flex-row items-center justify-center">
            <IconSymbol name="plus.circle.fill" size={20} color="white" />
            <ThemedText className="text-white font-semibold ml-2">Add to Collection</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity className="bg-purple-500 py-4 rounded-lg flex-row items-center justify-center">
            <IconSymbol name="gamecontroller.fill" size={20} color="white" />
            <ThemedText className="text-white font-semibold ml-2">Practice with Games</ThemedText>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ThemedView>
  );
}