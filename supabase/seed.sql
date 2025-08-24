-- Seed data for English Learning App
-- Initial data for development and testing

-- ==============================================
-- FEATURED COLLECTIONS
-- ==============================================

-- Insert featured collections
INSERT INTO collections (name, description, category, is_public, is_featured, icon_emoji, color_theme, created_by) VALUES
('Essential Daily Words', 'Common words used in everyday conversations', 'daily', true, true, '📅', 'blue', NULL),
('Business English', 'Professional vocabulary for workplace communication', 'business', true, true, '💼', 'purple', NULL),
('GenZ Vocabulary', 'Modern slang and expressions used by younger generations', 'genz', true, true, '🔥', 'orange', NULL),
('Common Collocations', 'Word combinations that native speakers use naturally', 'collocations', true, true, '🔗', 'green', NULL),
('Academic English', 'Advanced vocabulary for academic and formal writing', 'academic', true, true, '🎓', 'indigo', NULL),
('Travel & Tourism', 'Essential words for traveling and exploring', 'travel', true, true, '✈️', 'cyan', NULL);

-- ==============================================
-- SAMPLE WORDS WITH MEANINGS
-- ==============================================

-- Essential daily words
INSERT INTO words (word, pronunciation, difficulty_level, is_adult_content, moderation_status, download_priority, created_by) VALUES
('garden', '/ˈɡɑːrdən/', 1, false, 'approved', 90, NULL),
('coffee', '/ˈkɔːfi/', 1, false, 'approved', 95, NULL),
('meeting', '/ˈmiːtɪŋ/', 1, false, 'approved', 85, NULL),
('creative', '/kriˈeɪtɪv/', 2, false, 'approved', 70, NULL),
('collaborate', '/kəˈlæbəreɪt/', 2, false, 'approved', 75, NULL),
('innovative', '/ˈɪnəveɪtɪv/', 3, false, 'approved', 60, NULL),
('entrepreneur', '/ˌɑːntrəprəˈnɜːr/', 3, false, 'approved', 65, NULL),
('sustainable', '/səˈsteɪnəbl/', 3, false, 'approved', 55, NULL);

-- GenZ words
INSERT INTO words (word, pronunciation, difficulty_level, is_adult_content, moderation_status, download_priority, created_by) VALUES
('slay', '/sleɪ/', 2, false, 'approved', 80, NULL),
('vibe', '/vaɪb/', 1, false, 'approved', 85, NULL),
('ghosting', '/ˈɡoʊstɪŋ/', 2, false, 'approved', 75, NULL),
('flex', '/fleks/', 1, false, 'approved', 70, NULL),
('cap', '/kæp/', 2, false, 'approved', 65, NULL),
('periodt', '/ˈpɪriədt/', 2, false, 'approved', 60, NULL);

-- Business words
INSERT INTO words (word, pronunciation, difficulty_level, is_adult_content, moderation_status, download_priority, created_by) VALUES
('synergy', '/ˈsɪnərdʒi/', 3, false, 'approved', 70, NULL),
('leverage', '/ˈlevərɪdʒ/', 3, false, 'approved', 75, NULL),
('streamline', '/ˈstriːmlaɪn/', 3, false, 'approved', 65, NULL),
('optimize', '/ˈɑːptɪmaɪz/', 2, false, 'approved', 80, NULL);

-- ==============================================
-- WORD MEANINGS
-- ==============================================

-- Garden meanings
INSERT INTO word_meanings (word_id, part_of_speech, definition, example_sentence, context_tags, created_by) VALUES
((SELECT id FROM words WHERE word = 'garden'), 'noun', 'A piece of ground used for growing flowers, fruit, or vegetables', 'She spends every morning working in her garden.', ARRAY['home', 'nature', 'hobby'], NULL),
((SELECT id FROM words WHERE word = 'garden'), 'verb', 'To work in a garden; to cultivate plants', 'They love to garden on weekends.', ARRAY['hobby', 'activity', 'nature'], NULL);

-- Coffee meanings
INSERT INTO word_meanings (word_id, part_of_speech, definition, example_sentence, context_tags, created_by) VALUES
((SELECT id FROM words WHERE word = 'coffee'), 'noun', 'A hot drink made from roasted coffee beans', 'I need my morning coffee to wake up.', ARRAY['drink', 'daily', 'morning'], NULL),
((SELECT id FROM words WHERE word = 'coffee'), 'noun', 'The beans used to make this drink', 'They import coffee from Colombia.', ARRAY['business', 'agriculture'], NULL);

-- Meeting meanings
INSERT INTO word_meanings (word_id, part_of_speech, definition, example_sentence, context_tags, created_by) VALUES
((SELECT id FROM words WHERE word = 'meeting'), 'noun', 'A gathering of people for discussion or decision-making', 'We have a team meeting every Monday.', ARRAY['business', 'work', 'professional'], NULL);

-- Creative meanings
INSERT INTO word_meanings (word_id, part_of_speech, definition, example_sentence, context_tags, created_by) VALUES
((SELECT id FROM words WHERE word = 'creative'), 'adjective', 'Having or showing imagination and original ideas', 'She came up with a creative solution to the problem.', ARRAY['professional', 'art', 'innovative'], NULL),
((SELECT id FROM words WHERE word = 'creative'), 'noun', 'A person who works in creative industries', 'The company hired several talented creatives.', ARRAY['professional', 'job'], NULL);

-- Collaborate meanings
INSERT INTO word_meanings (word_id, part_of_speech, definition, example_sentence, context_tags, created_by) VALUES
((SELECT id FROM words WHERE word = 'collaborate'), 'verb', 'To work together with others on a project or task', 'The teams will collaborate on the new product launch.', ARRAY['business', 'teamwork', 'professional'], NULL);

-- GenZ word meanings
INSERT INTO word_meanings (word_id, part_of_speech, definition, example_sentence, context_tags, created_by) VALUES
((SELECT id FROM words WHERE word = 'slay'), 'verb', 'To do something exceptionally well; to excel', 'She absolutely slayed that presentation!', ARRAY['genz', 'praise', 'informal'], NULL),
((SELECT id FROM words WHERE word = 'vibe'), 'noun', 'The mood or atmosphere of a place or situation', 'This coffee shop has such a cozy vibe.', ARRAY['genz', 'casual', 'atmosphere'], NULL),
((SELECT id FROM words WHERE word = 'ghosting'), 'verb', 'Suddenly stopping all communication with someone', 'He started ghosting her after three dates.', ARRAY['genz', 'dating', 'social'], NULL),
((SELECT id FROM words WHERE word = 'flex'), 'verb', 'To show off or boast about something', 'Stop flexing your new car on social media.', ARRAY['genz', 'informal', 'social'], NULL),
((SELECT id FROM words WHERE word = 'cap'), 'noun', 'A lie or something untrue (no cap = no lie)', 'That story sounds like cap to me.', ARRAY['genz', 'slang', 'informal'], NULL);

-- Business word meanings
INSERT INTO word_meanings (word_id, part_of_speech, definition, example_sentence, context_tags, created_by) VALUES
((SELECT id FROM words WHERE word = 'synergy'), 'noun', 'The combined effect that is greater than the sum of individual parts', 'The synergy between the two departments improved productivity.', ARRAY['business', 'corporate', 'professional'], NULL),
((SELECT id FROM words WHERE word = 'leverage'), 'verb', 'To use something to maximum advantage', 'We need to leverage our existing resources.', ARRAY['business', 'strategy', 'professional'], NULL),
((SELECT id FROM words WHERE word = 'streamline'), 'verb', 'To make a process more efficient by simplifying it', 'The new system will streamline our workflow.', ARRAY['business', 'efficiency', 'professional'], NULL);

-- ==============================================
-- COLLECTION WORD ASSIGNMENTS
-- ==============================================

-- Essential Daily Words collection
INSERT INTO collection_words (collection_id, word_id, added_by, sort_order) VALUES
((SELECT id FROM collections WHERE name = 'Essential Daily Words'), (SELECT id FROM words WHERE word = 'garden'), NULL, 1),
((SELECT id FROM collections WHERE name = 'Essential Daily Words'), (SELECT id FROM words WHERE word = 'coffee'), NULL, 2),
((SELECT id FROM collections WHERE name = 'Essential Daily Words'), (SELECT id FROM words WHERE word = 'meeting'), NULL, 3),
((SELECT id FROM collections WHERE name = 'Essential Daily Words'), (SELECT id FROM words WHERE word = 'vibe'), NULL, 4);

-- Business English collection
INSERT INTO collection_words (collection_id, word_id, added_by, sort_order) VALUES
((SELECT id FROM collections WHERE name = 'Business English'), (SELECT id FROM words WHERE word = 'meeting'), NULL, 1),
((SELECT id FROM collections WHERE name = 'Business English'), (SELECT id FROM words WHERE word = 'collaborate'), NULL, 2),
((SELECT id FROM collections WHERE name = 'Business English'), (SELECT id FROM words WHERE word = 'synergy'), NULL, 3),
((SELECT id FROM collections WHERE name = 'Business English'), (SELECT id FROM words WHERE word = 'leverage'), NULL, 4),
((SELECT id FROM collections WHERE name = 'Business English'), (SELECT id FROM words WHERE word = 'streamline'), NULL, 5),
((SELECT id FROM collections WHERE name = 'Business English'), (SELECT id FROM words WHERE word = 'optimize'), NULL, 6);

-- GenZ Vocabulary collection
INSERT INTO collection_words (collection_id, word_id, added_by, sort_order) VALUES
((SELECT id FROM collections WHERE name = 'GenZ Vocabulary'), (SELECT id FROM words WHERE word = 'slay'), NULL, 1),
((SELECT id FROM collections WHERE name = 'GenZ Vocabulary'), (SELECT id FROM words WHERE word = 'vibe'), NULL, 2),
((SELECT id FROM collections WHERE name = 'GenZ Vocabulary'), (SELECT id FROM words WHERE word = 'ghosting'), NULL, 3),
((SELECT id FROM collections WHERE name = 'GenZ Vocabulary'), (SELECT id FROM words WHERE word = 'flex'), NULL, 4),
((SELECT id FROM collections WHERE name = 'GenZ Vocabulary'), (SELECT id FROM words WHERE word = 'cap'), NULL, 5),
((SELECT id FROM collections WHERE name = 'GenZ Vocabulary'), (SELECT id FROM words WHERE word = 'periodt'), NULL, 6);

-- ==============================================
-- SAMPLE CONVERSATIONS
-- ==============================================

-- Sample conversation for "garden" - Beginner level
INSERT INTO conversations (
    word_ids, 
    difficulty_level, 
    conversation_data, 
    generation_prompt,
    ai_model_used,
    estimated_duration_seconds,
    mobile_optimized,
    download_size_kb
) VALUES (
    ARRAY[(SELECT id FROM words WHERE word = 'garden')],
    1,
    '{
        "id": "conv_garden_beginner",
        "title": "Talking About Gardens",
        "scenario": "Two neighbors discussing their gardens",
        "estimated_duration_seconds": 120,
        "participants": ["Emma", "David"],
        "exchanges": [
            {
                "id": 1,
                "speaker": "Emma",
                "text": "Your garden looks beautiful this year!",
                "highlighted_words": ["garden"],
                "mobile_display": {
                    "bubble_style": "left",
                    "emphasis": ["garden"]
                }
            },
            {
                "id": 2,
                "speaker": "David", 
                "text": "Thank you! I spend time in my garden every morning.",
                "highlighted_words": ["garden"],
                "mobile_display": {
                    "bubble_style": "right",
                    "emphasis": ["garden"]
                }
            },
            {
                "id": 3,
                "speaker": "Emma",
                "text": "What do you grow in your garden?",
                "highlighted_words": ["garden"],
                "mobile_display": {
                    "bubble_style": "left", 
                    "emphasis": ["garden"]
                }
            },
            {
                "id": 4,
                "speaker": "David",
                "text": "I have vegetables and flowers. The garden gives me fresh tomatoes!",
                "highlighted_words": ["garden"],
                "mobile_display": {
                    "bubble_style": "right",
                    "emphasis": ["garden"]
                }
            }
        ],
        "mobile_interactions": {
            "tap_to_reveal": true,
            "voice_recording": true,
            "progress_tracking": true
        },
        "vocabulary_notes": {
            "garden": {
                "definition": "A piece of ground for growing plants",
                "mobile_pronunciation": "/ˈɡɑːrdən/",
                "usage_tip": "Can be used as both noun (a garden) and verb (to garden)"
            }
        }
    }'::jsonb,
    'Create a beginner conversation about gardens between neighbors',
    'manual',
    120,
    true,
    2
);

-- Sample conversation for "coffee" - Beginner level  
INSERT INTO conversations (
    word_ids,
    difficulty_level,
    conversation_data,
    generation_prompt,
    ai_model_used,
    estimated_duration_seconds,
    mobile_optimized,
    download_size_kb
) VALUES (
    ARRAY[(SELECT id FROM words WHERE word = 'coffee')],
    1,
    '{
        "id": "conv_coffee_beginner",
        "title": "Ordering Coffee",
        "scenario": "Customer ordering coffee at a café",
        "estimated_duration_seconds": 90,
        "participants": ["Alex", "Barista"],
        "exchanges": [
            {
                "id": 1,
                "speaker": "Barista",
                "text": "Good morning! What coffee would you like today?",
                "highlighted_words": ["coffee"],
                "mobile_display": {
                    "bubble_style": "left",
                    "emphasis": ["coffee"]
                }
            },
            {
                "id": 2,
                "speaker": "Alex",
                "text": "I would like a large coffee, please.",
                "highlighted_words": ["coffee"],
                "mobile_display": {
                    "bubble_style": "right",
                    "emphasis": ["coffee"]
                }
            },
            {
                "id": 3,
                "speaker": "Barista",
                "text": "Would you like milk in your coffee?",
                "highlighted_words": ["coffee"],
                "mobile_display": {
                    "bubble_style": "left",
                    "emphasis": ["coffee"]
                }
            },
            {
                "id": 4,
                "speaker": "Alex", 
                "text": "Yes, please. I love coffee with milk in the morning.",
                "highlighted_words": ["coffee"],
                "mobile_display": {
                    "bubble_style": "right",
                    "emphasis": ["coffee"]
                }
            }
        ],
        "mobile_interactions": {
            "tap_to_reveal": true,
            "voice_recording": true,
            "progress_tracking": true
        },
        "vocabulary_notes": {
            "coffee": {
                "definition": "A hot drink made from roasted coffee beans",
                "mobile_pronunciation": "/ˈkɔːfi/",
                "usage_tip": "Very common in daily conversations, especially in the morning"
            }
        }
    }'::jsonb,
    'Create a beginner conversation about ordering coffee',
    'manual',
    90,
    true,
    2
);

-- ==============================================
-- ANALYTICS SAMPLE DATA
-- ==============================================

-- Popular search terms
INSERT INTO word_search_analytics (word_searched, search_count, last_searched_at, found_results, result_count, created_conversation) VALUES
('garden', 45, NOW() - INTERVAL '1 hour', true, 1, true),
('coffee', 67, NOW() - INTERVAL '2 hours', true, 1, true),
('meeting', 23, NOW() - INTERVAL '3 hours', true, 1, false),
('hello', 89, NOW() - INTERVAL '1 day', false, 0, false),
('beautiful', 34, NOW() - INTERVAL '2 days', false, 0, false),
('collaborate', 12, NOW() - INTERVAL '3 days', true, 1, false);

-- ==============================================
-- UTILITY FUNCTIONS
-- ==============================================

-- Function to create a test user profile (for development)
CREATE OR REPLACE FUNCTION create_test_user_profile(
    user_id_param UUID,
    name_param VARCHAR DEFAULT 'Test User'
)
RETURNS VOID AS $$
BEGIN
    INSERT INTO user_profiles (
        id, 
        display_name, 
        current_level, 
        daily_word_target, 
        preferred_difficulty
    ) VALUES (
        user_id_param,
        name_param,
        1,
        5,
        1
    ) ON CONFLICT (id) DO NOTHING;
END;
$$ LANGUAGE plpgsql;

-- Function to add sample progress for a user
CREATE OR REPLACE FUNCTION add_sample_progress(user_id_param UUID)
RETURNS VOID AS $$
BEGIN
    -- Add progress for garden
    INSERT INTO mobile_user_progress (
        user_id, word_id, mastery_level, time_spent_seconds, 
        interaction_count, conversation_completions
    ) VALUES (
        user_id_param,
        (SELECT id FROM words WHERE word = 'garden'),
        2, 180, 5, 1
    ) ON CONFLICT (user_id, word_id) DO NOTHING;
    
    -- Add progress for coffee
    INSERT INTO mobile_user_progress (
        user_id, word_id, mastery_level, time_spent_seconds, 
        interaction_count, conversation_completions, is_favorite
    ) VALUES (
        user_id_param,
        (SELECT id FROM words WHERE word = 'coffee'),
        3, 240, 8, 2, true
    ) ON CONFLICT (user_id, word_id) DO NOTHING;
END;
$$ LANGUAGE plpgsql;