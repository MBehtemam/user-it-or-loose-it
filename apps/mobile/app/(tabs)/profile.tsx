import { ScrollView, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Colors } from '@/constants/Colors';

export default function ProfileScreen() {
  const colorScheme = useColorScheme();

  const stats = [
    { label: 'Words Learned', value: '247', icon: 'book.fill' },
    { label: 'Daily Streak', value: '12', icon: 'flame.fill' },
    { label: 'Minutes Practiced', value: '1,340', icon: 'clock.fill' },
    { label: 'Conversations', value: '18', icon: 'bubble.left.and.bubble.right.fill' },
  ];

  const achievements = [
    { title: 'First Steps', description: 'Complete your first word search', earned: true },
    { title: 'Conversation Master', description: 'Complete 10 AI conversations', earned: true },
    { title: 'Word Collector', description: 'Learn 100 new words', earned: true },
    { title: 'Streak Master', description: 'Maintain a 30-day streak', earned: false },
  ];

  return (
    <ThemedView className="flex-1">
      <View className="px-4 pt-12 pb-4">
        <ThemedText type="title" className="mb-6">Profile</ThemedText>
        
        {/* User Info */}
        <View className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm mb-6">
          <View className="flex-row items-center mb-4">
            <View className="bg-blue-500 w-16 h-16 rounded-full items-center justify-center mr-4">
              <ThemedText className="text-white text-xl font-bold">JD</ThemedText>
            </View>
            <View>
              <ThemedText type="defaultSemiBold" className="mb-1">John Doe</ThemedText>
              <ThemedText className="text-gray-600 dark:text-gray-400">English Learner</ThemedText>
            </View>
          </View>
          
          <View className="bg-blue-50 dark:bg-blue-900/30 p-3 rounded-lg">
            <ThemedText className="text-blue-800 dark:text-blue-200 text-sm font-semibold">Level: Intermediate</ThemedText>
          </View>
        </View>
      </View>

      <ScrollView className="flex-1 px-4">
        {/* Stats */}
        <View className="mb-6">
          <ThemedText type="subtitle" className="mb-4">Your Progress</ThemedText>
          <View className="flex-row flex-wrap gap-3">
            {stats.map((stat, index) => (
              <View key={index} className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm flex-1 min-w-[45%]">
                <IconSymbol name={stat.icon} size={24} color={Colors[colorScheme ?? 'light'].tint} />
                <ThemedText type="title" className="mt-2 mb-1">{stat.value}</ThemedText>
                <ThemedText className="text-gray-600 dark:text-gray-400 text-sm">{stat.label}</ThemedText>
              </View>
            ))}
          </View>
        </View>

        {/* Achievements */}
        <View className="mb-6">
          <ThemedText type="subtitle" className="mb-4">Achievements</ThemedText>
          <View className="space-y-3">
            {achievements.map((achievement, index) => (
              <View key={index} className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                <View className="flex-row items-center">
                  <View className={`w-10 h-10 rounded-full items-center justify-center mr-3 ${
                    achievement.earned ? 'bg-yellow-500' : 'bg-gray-300 dark:bg-gray-600'
                  }`}>
                    <IconSymbol 
                      name={achievement.earned ? 'star.fill' : 'star'} 
                      size={16} 
                      color={achievement.earned ? 'white' : Colors[colorScheme ?? 'light'].tabIconDefault} 
                    />
                  </View>
                  <View className="flex-1">
                    <ThemedText type="defaultSemiBold" className="mb-1">{achievement.title}</ThemedText>
                    <ThemedText className="text-gray-600 dark:text-gray-400 text-sm">
                      {achievement.description}
                    </ThemedText>
                  </View>
                  {achievement.earned && (
                    <IconSymbol name="checkmark.circle.fill" size={20} color="#10B981" />
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Settings */}
        <View className="mb-8">
          <ThemedText type="subtitle" className="mb-4">Settings</ThemedText>
          <View className="bg-white dark:bg-gray-800 rounded-lg shadow-sm">
            {[
              { title: 'Notifications', icon: 'bell.fill' },
              { title: 'Language Preferences', icon: 'globe' },
              { title: 'Study Reminders', icon: 'alarm.fill' },
              { title: 'Privacy & Security', icon: 'shield.fill' },
              { title: 'Help & Support', icon: 'questionmark.circle.fill' },
            ].map((item, index) => (
              <TouchableOpacity 
                key={index} 
                className={`p-4 flex-row items-center justify-between ${
                  index < 4 ? 'border-b border-gray-200 dark:border-gray-700' : ''
                }`}
              >
                <View className="flex-row items-center">
                  <IconSymbol name={item.icon} size={20} color={Colors[colorScheme ?? 'light'].tabIconDefault} />
                  <ThemedText className="ml-3">{item.title}</ThemedText>
                </View>
                <IconSymbol name="chevron.right" size={16} color={Colors[colorScheme ?? 'light'].tabIconDefault} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </ThemedView>
  );
}