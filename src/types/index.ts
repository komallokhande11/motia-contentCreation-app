export interface ContentRequest {
  topic: string;
  target_platforms: Platform[];
  urgency_level: UrgencyLevel;
  audience: Audience;
  content_type: ContentType;
  word_count?: number;
  metadata?: Record<string, any>;
}

export type Platform = 'blog' | 'twitter' | 'linkedin' | 'newsletter' | 'medium';
export type UrgencyLevel = 'low' | 'medium' | 'high' | 'urgent';
export type ContentType = 'article' | 'social_post' | 'newsletter' | 'video_script';

export interface Audience {
  demographics: string;
  interests: string[];
  expertise_level: 'beginner' | 'intermediate' | 'expert';
  language?: string;
  region?: string;
}

export interface ResearchData {
  topic: string;
  sources: Source[];
  key_insights: string[];
  trending_aspects: string[];
  competitor_analysis: CompetitorContent[];
  search_volume?: number;
  difficulty_score?: number;
}

export interface Source {
  url: string;
  title: string;
  content: string;
  credibility_score: number;
  last_updated: Date;
  domain_authority: number;
}

export interface CompetitorContent {
  platform: Platform;
  title: string;
  url: string;
  engagement_metrics: EngagementMetrics;
  publish_date: Date;
}

export interface EngagementMetrics {
  views?: number;
  likes?: number;
  shares?: number;
  comments?: number;
  click_through_rate?: number;
}

export interface GeneratedContent {
  id: string;
  topic: string;
  platform: Platform;
  content: string;
  title?: string;
  summary?: string;
  hashtags?: string[];
  ai_model_used: string;
  generation_timestamp: Date;
  metadata: Record<string, any>;
}

export interface QualityCheckResult {
  content_id: string;
  plagiarism_score: number;
  originality_score: number;
  fact_check_score: number;
  sentiment_score: number;
  brand_compliance_score: number;
  overall_score: number;
  issues: QualityIssue[];
  recommendations: string[];
}

export interface QualityIssue {
  type: 'plagiarism' | 'fact_check' | 'sentiment' | 'brand_compliance';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  suggestion: string;
}

export interface PublishingResult {
  content_id: string;
  platform: Platform;
  published_url?: string;
  publish_timestamp: Date;
  status: 'success' | 'failed' | 'scheduled';
  error_message?: string;
  platform_metrics?: PlatformMetrics;
}

export interface PlatformMetrics {
  platform: Platform;
  reach?: number;
  engagement?: number;
  clicks?: number;
  conversions?: number;
}

export interface PerformanceData {
  content_id: string;
  platform: Platform;
  metrics: PerformanceMetrics;
  analysis_timestamp: Date;
  insights: string[];
  recommendations: string[];
}

export interface PerformanceMetrics {
  views: number;
  likes: number;
  shares: number;
  comments: number;
  click_through_rate: number;
  time_on_page?: number;
  bounce_rate?: number;
  conversion_rate?: number;
}

export interface StrategyInsight {
  topic: string;
  platform: Platform;
  performance_score: number;
  trending_score: number;
  competition_level: 'low' | 'medium' | 'high';
  recommended_action: string;
  estimated_impact: string;
  next_best_time?: Date;
}

export interface WorkflowState {
  request_id: string;
  current_step: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  data: Record<string, any>;
  errors: string[];
  created_at: Date;
  updated_at: Date;
}

export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: Date;
}

export interface EventPayload<T = any> {
  event_type: string;
  data: T;
  timestamp: Date;
  workflow_id: string;
  step_id: string;
}
