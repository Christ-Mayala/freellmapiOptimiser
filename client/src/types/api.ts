export interface ApiResponse {
  success: boolean;
  message?: string;
  data?: unknown;
}

export interface Conversation {
  id: string;
  title?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ApiKey {
  id: number;
  platform: string;
  key: string;
  maskedKey: string;
  label?: string;
  status: 'healthy' | 'rate_limited' | 'invalid' | 'error' | 'unknown';
  lastCheckedAt?: string;
}

export interface HealthData {
  platforms: HealthPlatform[];
  keys: ApiKey[];
}

export interface HealthPlatform {
  platform: string;
  totalKeys: number;
  healthyKeys: number;
  rateLimitedKeys: number;
  invalidKeys: number;
  errorKeys: number;
  unknownKeys: number;
}

export interface AnalyticsSummary {
  byCategory: unknown[];
  byPlatform: unknown[];
  detailed: unknown[];
  errors: AnalyticsError[];
}

export interface AnalyticsError {
  message: string;
  timestamp?: string;
  severity?: 'high' | 'medium' | 'low';
}

export interface ModelInfo {
  modelId: string;
  platform: string;
  displayName: string;
  contextWindow?: number;
}

export interface ChatCompletionResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Choice[];
  usage: Usage;
}

export interface Choice {
  index: number;
  message: Message;
  finish_reason?: string;
}

export interface Message {
  role: 'assistant' | 'function' | 'tool';
  content: string;
}

export interface Usage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface FallbackEntry {
  id: number;
  name: string;
  type: string;
  status: string;
  lastCheckedAt?: string;
}

export interface ProfileData {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role?: string;
  isPremium?: boolean;
  premiumUntil?: string;
}