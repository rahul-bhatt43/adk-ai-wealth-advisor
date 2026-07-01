import { LLMRegistry } from '@google/adk';
import { OllamaLlm } from './OllamaLlm.js';

// Register the custom LLM provider in the Google ADK Registry
LLMRegistry.register(OllamaLlm);
console.log('[OllamaLlm] Registered Ollama custom LLM provider in LLMRegistry.');
