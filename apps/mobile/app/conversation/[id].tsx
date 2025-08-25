import { View, ScrollView, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Colors } from '@/constants/Colors';

export default function ConversationDetailScreen() {
  const { id: _id } = useLocalSearchParams();
  const router = useRouter();
  const colorScheme = useColorScheme();

  // Placeholder conversation data - in real app this would be fetched based on id
  const conversation = {
    title: 'At the Restaurant',
    level: 'Beginner',
    duration: '3 min',
    description: 'Learn how to order food and interact with restaurant staff',
    keyVocabulary: ['menu', 'order', 'delicious', 'waiter', 'bill', 'reservation'],
    dialogue: [
      { speaker: 'Waiter', text: 'Good evening! Do you have a reservation?' },
      { speaker: 'You', text: 'Yes, it\'s under the name Smith.' },
      { speaker: 'Waiter', text: 'Perfect! Right this way, please. Here\'s your table.' },
      { speaker: 'You', text: 'Thank you. Could I see the menu, please?' },
      { speaker: 'Waiter', text: 'Of course! Here you go. Can I get you something to drink?' },
      { speaker: 'You', text: 'I\'ll have a glass of water and some time to look at the menu.' },
      { speaker: 'Waiter', text: 'Certainly. I\'ll be back in a few minutes to take your order.' },
    ],
    learningGoals: [
      'Making restaurant reservations',
      'Ordering food and drinks politely',
      'Understanding menu vocabulary',
      'Asking for the bill'
    ]
  };

  return (
    <ThemedView className="flex-1">
      {/* Header */}
      <View className="px-4 pt-12 pb-4 flex-row items-center">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <IconSymbol name="chevron.left" size={24} color={Colors[colorScheme ?? 'light'].text} />
        </TouchableOpacity>
        <ThemedText type="title" className="flex-1">Conversation</ThemedText>
        <TouchableOpacity>
          <IconSymbol name="bookmark" size={24} color={Colors[colorScheme ?? 'light'].tabIconDefault} />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 px-4">
        {/* Conversation Info */}
        <View className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm mb-6">
          <ThemedText type="title" className="mb-2">{conversation.title}</ThemedText>
          <ThemedText className="text-gray-600 dark:text-gray-400 mb-4">{conversation.description}</ThemedText>
          
          <View className="flex-row items-center space-x-6 mb-4">
            <View className="flex-row items-center">
              <IconSymbol name="graduationcap" size={16} color={Colors[colorScheme ?? 'light'].tabIconDefault} />
              <ThemedText className="text-sm text-gray-600 dark:text-gray-400 ml-1">{conversation.level}</ThemedText>
            </View>
            <View className="flex-row items-center">
              <IconSymbol name="clock" size={16} color={Colors[colorScheme ?? 'light'].tabIconDefault} />
              <ThemedText className="text-sm text-gray-600 dark:text-gray-400 ml-1">{conversation.duration}</ThemedText>
            </View>
          </View>

          <TouchableOpacity className="bg-blue-500 py-4 rounded-lg flex-row items-center justify-center">
            <IconSymbol name="play.fill" size={20} color="white" />
            <ThemedText className="text-white font-semibold ml-2">Start Conversation</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Key Vocabulary */}
        <View className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm mb-6">
          <ThemedText type="subtitle" className="mb-3">Key Vocabulary</ThemedText>
          <View className="flex-row flex-wrap gap-2">
            {conversation.keyVocabulary.map((word, index) => (
              <TouchableOpacity key={index} className="bg-blue-100 dark:bg-blue-900 px-3 py-2 rounded-lg">
                <ThemedText className="text-blue-800 dark:text-blue-200">{word}</ThemedText>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Learning Goals */}
        <View className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm mb-6">
          <ThemedText type="subtitle" className="mb-3">What You&apos;ll Learn</ThemedText>
          <View className="space-y-2">
            {conversation.learningGoals.map((goal, index) => (
              <View key={index} className="flex-row items-center">
                <View className="bg-green-500 w-2 h-2 rounded-full mr-3" />
                <ThemedText className="flex-1 text-gray-800 dark:text-gray-200">{goal}</ThemedText>
              </View>
            ))}
          </View>
        </View>

        {/* Dialogue Preview */}
        <View className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm mb-6">
          <ThemedText type="subtitle" className="mb-3">Dialogue Preview</ThemedText>
          <View className="space-y-3">
            {conversation.dialogue.slice(0, 4).map((line, index) => (
              <View key={index} className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                <ThemedText className="text-blue-600 dark:text-blue-400 font-semibold text-sm mb-1">
                  {line.speaker}
                </ThemedText>
                <ThemedText className="text-gray-800 dark:text-gray-200">{line.text}</ThemedText>
              </View>
            ))}
            <View className="items-center pt-2">
              <ThemedText className="text-gray-500 dark:text-gray-400 text-sm">
                ...and {conversation.dialogue.length - 4} more lines
              </ThemedText>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View className="space-y-3 mb-8">
          <TouchableOpacity className="bg-green-500 py-4 rounded-lg flex-row items-center justify-center">
            <IconSymbol name="text.bubble.fill" size={20} color="white" />
            <ThemedText className="text-white font-semibold ml-2">Practice Mode</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity className="bg-purple-500 py-4 rounded-lg flex-row items-center justify-center">
            <IconSymbol name="mic.fill" size={20} color="white" />
            <ThemedText className="text-white font-semibold ml-2">Record Yourself</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity className="border border-gray-300 dark:border-gray-600 py-4 rounded-lg flex-row items-center justify-center">
            <IconSymbol name="doc.text" size={20} color={Colors[colorScheme ?? 'light'].text} />
            <ThemedText className="font-semibold ml-2">View Transcript</ThemedText>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ThemedView>
  );
}