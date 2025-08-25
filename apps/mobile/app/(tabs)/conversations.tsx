import { ScrollView, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Colors } from '@/constants/Colors';

export default function ConversationsScreen() {
  const colorScheme = useColorScheme();

  const conversations = [
    { id: 1, title: 'At the Restaurant', level: 'Beginner', duration: '3 min', words: ['menu', 'order', 'delicious'] },
    { id: 2, title: 'Job Interview', level: 'Intermediate', duration: '5 min', words: ['experience', 'qualifications', 'opportunity'] },
    { id: 3, title: 'Travel Planning', level: 'Advanced', duration: '7 min', words: ['itinerary', 'accommodation', 'destination'] },
  ];

  return (
    <ThemedView className="flex-1">
      <View className="px-4 pt-12 pb-4">
        <ThemedText type="title" className="mb-6">AI Conversations</ThemedText>
        <ThemedText className="text-gray-600 dark:text-gray-400 mb-6">
          Practice English with AI-generated conversations
        </ThemedText>
      </View>

      <ScrollView className="flex-1 px-4">
        <View className="space-y-4">
          {conversations.map((conversation) => (
            <TouchableOpacity key={conversation.id} className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
              <View className="flex-row justify-between items-start mb-3">
                <View className="flex-1">
                  <ThemedText type="defaultSemiBold" className="mb-1">{conversation.title}</ThemedText>
                  <View className="flex-row items-center space-x-4">
                    <View className="flex-row items-center">
                      <IconSymbol name="graduationcap" size={14} color={Colors[colorScheme ?? 'light'].tabIconDefault} />
                      <ThemedText className="text-sm text-gray-600 dark:text-gray-400 ml-1">{conversation.level}</ThemedText>
                    </View>
                    <View className="flex-row items-center">
                      <IconSymbol name="clock" size={14} color={Colors[colorScheme ?? 'light'].tabIconDefault} />
                      <ThemedText className="text-sm text-gray-600 dark:text-gray-400 ml-1">{conversation.duration}</ThemedText>
                    </View>
                  </View>
                </View>
                <IconSymbol name="play.fill" size={20} color={Colors[colorScheme ?? 'light'].tint} />
              </View>
              
              <View className="flex-row flex-wrap gap-2">
                {conversation.words.map((word, index) => (
                  <View key={index} className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded">
                    <ThemedText className="text-xs text-blue-800 dark:text-blue-200">{word}</ThemedText>
                  </View>
                ))}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </ThemedView>
  );
}