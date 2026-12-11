/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Message } from './storage';

export interface ConversationalSuggestion {
  id: string;
  textOromoo: string;
  translationEn: string;
  category: 'culture' | 'language' | 'creative' | 'proverb' | 'daily' | 'followup';
}

/**
 * Intelligent context-aware conversational suggestions in Afaan Oromoo
 * Designed to sustain natural dialogue turns with 1-tap/spoken follow-ups
 */
export function getContextualSuggestions(messages: Message[]): ConversationalSuggestion[] {
  if (!messages || messages.length === 0) {
    return [
      {
        id: 'start-1',
        textOromoo: "Afaan Oromoo dabalata na barsiisi",
        translationEn: "Teach me more Afaan Oromoo phrases",
        category: 'language'
      },
      {
        id: 'start-2',
        textOromoo: "Waa'ee Sirna Gadaa natti himi",
        translationEn: "Tell me about the Gadaa system",
        category: 'culture'
      },
      {
        id: 'start-3',
        textOromoo: "Mammaaksa Oromoo beekamaa tokko naaf himi",
        translationEn: "Share a famous Oromo proverb with me",
        category: 'proverb'
      }
    ];
  }

  // Find the last model message and recent user messages
  const lastModelMsg = [...messages].reverse().find(m => m.role === 'model' && m.text.trim().length > 0);
  const lastUserMsg = [...messages].reverse().find(m => m.role === 'user' && m.text.trim().length > 0);
  
  const combinedContext = ((lastUserMsg?.text || '') + ' ' + (lastModelMsg?.text || '')).toLowerCase();

  // 1. Cultural & Historical Context (Gadaa, Irreecha, Aadaa, Odaa)
  if (
    combinedContext.includes('gadaa') ||
    combinedContext.includes('irreecha') ||
    combinedContext.includes('aadaa') ||
    combinedContext.includes('seenaa') ||
    combinedContext.includes('odaa') ||
    combinedContext.includes('ayyaana')
  ) {
    return [
      {
        id: 'cult-1',
        textOromoo: "Miseensota Gadaa fi gulantaalee isaanii ibsi",
        translationEn: "Explain the Gadaa grades and age sets",
        category: 'culture'
      },
      {
        id: 'cult-2',
        textOromoo: "Irreechi yoom fi eessatti kabajama?",
        translationEn: "When and where is Irreecha celebrated?",
        category: 'culture'
      },
      {
        id: 'cult-3',
        textOromoo: "Fakkii aadaa Oromoo calaqqisiisu uumi",
        translationEn: "Generate an image representing Oromo culture",
        category: 'creative'
      }
    ];
  }

  // 2. Language learning, Vocabulary, Grammar, Pronunciation
  if (
    combinedContext.includes('barsiisi') ||
    combinedContext.includes('hiika') ||
    combinedContext.includes('afaan') ||
    combinedContext.includes('jecha') ||
    combinedContext.includes('hima') ||
    combinedContext.includes('grammar') ||
    combinedContext.includes('learn')
  ) {
    return [
      {
        id: 'lang-1',
        textOromoo: "Fakkeenya himaa biraa naaf kenni",
        translationEn: "Give me another example sentence",
        category: 'language'
      },
      {
        id: 'lang-2',
        textOromoo: "Jecha kana dubbii guyyaa guyyaa keessatti akkamitti fayyadamna?",
        translationEn: "How is this word used in daily conversation?",
        category: 'language'
      },
      {
        id: 'lang-3',
        textOromoo: "Jecha walfakkaataa fi faallaa isaa natti himi",
        translationEn: "Tell me synonyms and antonyms for this",
        category: 'language'
      }
    ];
  }

  // 3. Proverb & Wisdom Context (Mammaaksa, Ogeeyyii)
  if (
    combinedContext.includes('mammaaksa') ||
    combinedContext.includes('makmaaksa') ||
    combinedContext.includes('proverb') ||
    combinedContext.includes('dursaa') ||
    combinedContext.includes('ogummaa')
  ) {
    return [
      {
        id: 'prov-1',
        textOromoo: "Mammaaksi kun ergaa akkamii qaba?",
        translationEn: "What is the deeper meaning of this proverb?",
        category: 'proverb'
      },
      {
        id: 'prov-2',
        textOromoo: "Mammaaksa waa'ee obsaa fi jabaachuu natti himi",
        translationEn: "Tell me a proverb about patience and resilience",
        category: 'proverb'
      },
      {
        id: 'prov-3',
        textOromoo: "Yoom fi haala akkamii keessatti dubbatama?",
        translationEn: "In what situation is this proverb spoken?",
        category: 'followup'
      }
    ];
  }

  // 4. Media & Visual Creation Context
  if (
    combinedContext.includes('fakkii') ||
    combinedContext.includes('viidiyoo') ||
    combinedContext.includes('giraafiksii') ||
    combinedContext.includes('image') ||
    combinedContext.includes('video') ||
    combinedContext.includes('graphic')
  ) {
    return [
      {
        id: 'med-1',
        textOromoo: "Bifa fi halluu biraatiin irra deebi'ii uumi",
        translationEn: "Recreate this with different artistic colors",
        category: 'creative'
      },
      {
        id: 'med-2',
        textOromoo: "Waa'ee fakkii kanaa ibsa dabalataa naaf kenni",
        translationEn: "Give me more descriptive context about this image",
        category: 'followup'
      },
      {
        id: 'med-3',
        textOromoo: "Viidiyoo sochii fakkii kana waliin walsimu tolchi",
        translationEn: "Create an animated motion video matching this",
        category: 'creative'
      }
    ];
  }

  // 5. Daily Greeting & General Conversational Continuity
  if (
    combinedContext.includes('akkam') ||
    combinedContext.includes('nagaan') ||
    combinedContext.includes('fayyaa') ||
    combinedContext.includes('ashamaa') ||
    messages.length <= 2
  ) {
    return [
      {
        id: 'greet-1',
        textOromoo: "Har'a waan haaraa maal natti himta?",
        translationEn: "What new insights will you share today?",
        category: 'daily'
      },
      {
        id: 'greet-2',
        textOromoo: "Jecha Afaan Oromoo 5 beekamoo na barsiisi",
        translationEn: "Teach me 5 essential Afaan Oromoo words",
        category: 'language'
      },
      {
        id: 'greet-3',
        textOromoo: "Waa'ee Oromiyaa fi teessuma ishee natti himi",
        translationEn: "Tell me about Oromia geography & regions",
        category: 'culture'
      }
    ];
  }

  // 6. Natural Conversational Deepening Follow-ups
  return [
    {
      id: 'gen-1',
      textOromoo: "Bal'inaan natti ibsi maaloo",
      translationEn: "Please explain this in more detail",
      category: 'followup'
    },
    {
      id: 'gen-2',
      textOromoo: "Fakkeenya qabatamaa naaf kenni",
      translationEn: "Give me a practical real-world example",
      category: 'followup'
    },
    {
      id: 'gen-3',
      textOromoo: "Gaaffii biraa kanatti dhihaatu maal gaafachuu danda'a?",
      translationEn: "What related follow-up question should I explore?",
      category: 'followup'
    }
  ];
}
