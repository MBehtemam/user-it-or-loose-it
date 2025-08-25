// AI Service for Local LM Studio Integration
// Handles conversation generation with local models
import OpenAI from 'openai';

// Initialize OpenAI client with local LM Studio endpoint
const openai = new OpenAI({
  baseURL: process.env.AI_BASE_URL || 'http://127.0.0.1:1234/v1',
  apiKey: process.env.AI_API_KEY || 'lm-studio', // LM Studio doesn't require a real key
});

export interface ConversationRequest {
  words: Array<{
    id: number;
    word: string;
    meanings: Array<{
      definition: string;
      partOfSpeech?: string;
      example?: string;
    }>;
  }>;
  difficultyLevel: 1 | 2 | 3;
  scenario?: string;
}

export interface GeneratedConversation {
  title: string;
  scenario: string;
  participants: string[];
  exchanges: Array<{
    id: number;
    speaker: string;
    text: string;
    highlighted_words: string[];
    mobile_display?: {
      bubble_style: 'left' | 'right';
      emphasis?: string[];
    };
  }>;
  vocabulary_notes: Record<string, {
    definition: string;
    mobile_pronunciation?: string;
    usage_tip?: string;
  }>;
  estimated_duration_seconds: number;
  difficulty_level: number;
}

export class AIConversationService {
  private getSystemPrompt(difficultyLevel: number): string {
    const difficulty = difficultyLevel === 1 ? 'Beginner' : 
                     difficultyLevel === 2 ? 'Intermediate' : 'Advanced';
    
    return `You are an English learning conversation generator optimized for mobile devices.

Create natural, engaging conversations that help users learn specific English words in context.

Requirements:
- Difficulty Level: ${difficulty}
- Mobile-optimized: Each exchange should be 1-2 sentences maximum
- Natural flow: Create realistic conversation scenarios
- Educational: Naturally incorporate target words multiple times
- Age-appropriate: Content suitable for all ages
- Duration: 6-8 total exchanges for mobile attention spans
- Participants: 2-3 people maximum for clarity

Response Format: Return ONLY a valid JSON object with this exact structure:
{
  "title": "conversation title",
  "scenario": "brief scenario description",
  "participants": ["Person1", "Person2"],
  "exchanges": [
    {
      "id": 1,
      "speaker": "Person1",
      "text": "conversation text here",
      "highlighted_words": ["target", "words"],
      "mobile_display": {
        "bubble_style": "left",
        "emphasis": ["target"]
      }
    }
  ],
  "vocabulary_notes": {
    "target": {
      "definition": "clear definition",
      "mobile_pronunciation": "/pronunciation/",
      "usage_tip": "helpful usage context"
    }
  },
  "estimated_duration_seconds": 180,
  "difficulty_level": ${difficultyLevel}
}`;
  }

  private buildUserPrompt(request: ConversationRequest): string {
    const { words, scenario, difficultyLevel } = request;
    const wordsList = words.map(w => `"${w.word}" (${w.meanings[0]?.definition || 'no definition'})`).join(', ');
    const scenarioText = scenario || this.getRandomScenario();

    const difficultyGuidance = {
      1: 'Use simple, everyday language. Short sentences. Basic vocabulary.',
      2: 'Use more varied vocabulary. Natural conversational flow. Some complex sentences.',
      3: 'Use sophisticated language. Include idioms, nuances, and professional terminology.'
    };

    return `Create a ${difficultyGuidance[difficultyLevel as keyof typeof difficultyGuidance]} conversation about: ${scenarioText}

Target words to naturally incorporate: ${wordsList}

Make sure each target word appears at least once in the conversation, used naturally in context. The conversation should feel realistic and help learners understand how these words are used in real situations.`;
  }

  private getRandomScenario(): string {
    const scenarios = [
      'ordering coffee at a café',
      'shopping for groceries',
      'meeting new people at a party',
      'asking for directions in a city',
      'dining at a restaurant',
      'planning a weekend trip',
      'discussing hobbies with friends',
      'visiting a doctor',
      'opening a bank account',
      'using public transportation'
    ];
    return scenarios[Math.floor(Math.random() * scenarios.length)];
  }

  async generateConversation(request: ConversationRequest): Promise<GeneratedConversation> {
    try {
      const systemPrompt = this.getSystemPrompt(request.difficultyLevel);
      const userPrompt = this.buildUserPrompt(request);

      console.log('🤖 Generating conversation with local LM Studio...');
      console.log('Model:', process.env.AI_MODEL);
      console.log('Words:', request.words.map(w => w.word).join(', '));
      
      const response = await openai.chat.completions.create({
        model: process.env.AI_MODEL || 'deepseek/deepseek-r1-0528-qwen3-8b',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 1500,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No content generated from AI model');
      }

      // Parse the JSON response
      let conversation: GeneratedConversation;
      try {
        // Clean up potential markdown code blocks
        const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
        conversation = JSON.parse(cleanContent);
      } catch (parseError) {
        console.error('Failed to parse AI response:', content);
        throw new Error('Invalid JSON response from AI model');
      }

      // Validate and enhance the response
      conversation = this.validateAndEnhanceConversation(conversation, request);

      console.log('✅ Conversation generated successfully');
      console.log('Title:', conversation.title);
      console.log('Exchanges:', conversation.exchanges.length);
      
      return conversation;

    } catch (error) {
      console.error('AI Conversation Generation Error:', error);
      
      // Fallback to enhanced mock data if AI fails
      console.log('🔄 Falling back to enhanced mock conversation');
      return this.generateEnhancedMockConversation(request);
    }
  }

  private validateAndEnhanceConversation(
    conversation: GeneratedConversation, 
    request: ConversationRequest
  ): GeneratedConversation {
    // Ensure all required fields exist
    if (!conversation.title) conversation.title = `Learning: ${request.words.map(w => w.word).join(', ')}`;
    if (!conversation.scenario) conversation.scenario = request.scenario || this.getRandomScenario();
    if (!conversation.participants?.length) conversation.participants = ['Alex', 'Jordan'];
    if (!conversation.exchanges?.length) throw new Error('No conversation exchanges generated');
    
    // Add mobile display properties if missing
    conversation.exchanges = conversation.exchanges.map((exchange, index) => ({
      ...exchange,
      id: exchange.id || index + 1,
      mobile_display: exchange.mobile_display || {
        bubble_style: index % 2 === 0 ? 'left' : 'right',
        emphasis: exchange.highlighted_words || []
      }
    }));

    // Ensure vocabulary notes exist for all target words
    request.words.forEach(word => {
      if (!conversation.vocabulary_notes[word.word]) {
        conversation.vocabulary_notes[word.word] = {
          definition: word.meanings[0]?.definition || 'No definition available',
          mobile_pronunciation: `/${word.word}/`, // Simplified pronunciation
          usage_tip: `"${word.word}" is commonly used in everyday conversation`
        };
      }
    });

    // Set estimated duration
    conversation.estimated_duration_seconds = conversation.exchanges.length * 25; // ~25 seconds per exchange
    conversation.difficulty_level = request.difficultyLevel;

    return conversation;
  }

  private generateEnhancedMockConversation(request: ConversationRequest): GeneratedConversation {
    const { words, difficultyLevel, scenario } = request;
    const scenarioText = scenario || this.getRandomScenario();
    const targetWords = words.map(w => w.word);
    
    const difficulty = difficultyLevel === 1 ? 'Beginner' : 
                     difficultyLevel === 2 ? 'Intermediate' : 'Advanced';

    return {
      title: `${difficulty} Conversation: ${scenarioText}`,
      scenario: scenarioText,
      participants: ['Alex', 'Jordan', 'Casey'],
      exchanges: [
        {
          id: 1,
          speaker: 'Alex',
          text: `Hey, I was thinking about ${targetWords[0] || 'this topic'}. Have you tried it before?`,
          highlighted_words: [targetWords[0] || 'topic'],
          mobile_display: {
            bubble_style: 'left',
            emphasis: [targetWords[0] || 'topic']
          }
        },
        {
          id: 2,
          speaker: 'Jordan',
          text: `Yes! I think ${targetWords[0] || 'that'} is really interesting. What got you interested in it?`,
          highlighted_words: [targetWords[0] || 'that'],
          mobile_display: {
            bubble_style: 'right',
            emphasis: [targetWords[0] || 'that']
          }
        },
        {
          id: 3,
          speaker: 'Alex',
          text: difficultyLevel === 1 
            ? `I heard it's good. Maybe we can try it together?`
            : difficultyLevel === 2 
            ? `I read about it online and it seems like something worth exploring.`
            : `I've been researching it extensively and found some compelling evidence for its effectiveness.`,
          highlighted_words: words.length > 1 ? [targetWords[1]] : [],
          mobile_display: {
            bubble_style: 'left',
            emphasis: words.length > 1 ? [targetWords[1]] : []
          }
        },
        {
          id: 4,
          speaker: 'Jordan',
          text: `That sounds great! Let's plan something for this weekend.`,
          highlighted_words: [],
          mobile_display: {
            bubble_style: 'right',
            emphasis: []
          }
        }
      ],
      vocabulary_notes: Object.fromEntries(
        words.map(word => [
          word.word,
          {
            definition: word.meanings[0]?.definition || 'No definition available',
            mobile_pronunciation: `/${word.word}/`,
            usage_tip: `"${word.word}" is commonly used when ${scenarioText}`
          }
        ])
      ),
      estimated_duration_seconds: 120,
      difficulty_level: difficultyLevel
    };
  }

  async testConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${process.env.AI_BASE_URL}/models`);
      const models = await response.json();
      console.log('✅ LM Studio connection successful');
      console.log('Available models:', models.data?.map((m: any) => m.id) || []);
      return true;
    } catch (error) {
      console.error('❌ LM Studio connection failed:', error);
      return false;
    }
  }
}

export const aiService = new AIConversationService();