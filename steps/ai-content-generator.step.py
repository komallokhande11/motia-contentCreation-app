#!/usr/bin/env python3
"""
AI Content Generator Step - Multi-model content generation with platform optimization
Subscribes to: content.research.completed
Emits: content.generation.completed
"""

import asyncio
import json
import logging
import uuid
from datetime import datetime
from typing import Dict, List, Any, Optional
from dataclasses import dataclass, asdict
import openai
from anthropic import Anthropic
import os
from dotenv import load_dotenv
import requests

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configure API clients
openai.api_key = os.getenv('OPENAI_API_KEY')
anthropic_client = Anthropic(api_key=os.getenv('ANTHROPIC_API_KEY'))

@dataclass
class GeneratedContent:
    id: str
    topic: str
    platform: str
    content: str
    title: Optional[str]
    summary: Optional[str]
    hashtags: List[str]
    ai_model_used: str
    generation_timestamp: datetime
    metadata: Dict[str, Any]

class ContentGenerator:
    def __init__(self):
        self.ai_providers = {
            'openai': {
                'gpt-4': 'gpt-4',
                'gpt-3.5-turbo': 'gpt-3.5-turbo'
            },
            'anthropic': {
                'claude-3-sonnet': 'claude-3-sonnet-20240229',
                'claude-3-haiku': 'claude-3-haiku-20240307'
            }
        }
        
        self.platform_prompts = {
            'blog': self._get_blog_prompt,
            'twitter': self._get_twitter_prompt,
            'linkedin': self._get_linkedin_prompt,
            'newsletter': self._get_newsletter_prompt,
            'medium': self._get_medium_prompt
        }
        
        self.fallback_models = {
            'openai': 'gpt-3.5-turbo',
            'anthropic': 'claude-3-haiku-20240307'
        }
    
    async def generate_content(
        self,
        topic: str,
        research_data: Dict[str, Any],
        target_platforms: List[str],
        audience: Dict[str, Any],
        content_type: str,
        word_count: Optional[int] = None
    ) -> List[GeneratedContent]:
        """Generate content for multiple platforms using AI models"""
        logger.info(f"Starting content generation for topic: {topic}")
        
        generated_content = []
        
        for platform in target_platforms:
            try:
                content = await self._generate_platform_content(
                    topic, research_data, platform, audience, content_type, word_count
                )
                generated_content.append(content)
                logger.info(f"Generated content for {platform}")
            except Exception as e:
                logger.error(f"Failed to generate content for {platform}: {str(e)}")
                # Generate fallback content
                fallback_content = await self._generate_fallback_content(
                    topic, platform, audience, content_type
                )
                generated_content.append(fallback_content)
        
        logger.info(f"Content generation completed for {len(generated_content)} platforms")
        return generated_content
    
    async def _generate_platform_content(
        self,
        topic: str,
        research_data: Dict[str, Any],
        platform: str,
        audience: Dict[str, Any],
        content_type: str,
        word_count: Optional[int]
    ) -> GeneratedContent:
        """Generate content for a specific platform"""
        
        # Get platform-specific prompt
        prompt_generator = self.platform_prompts.get(platform, self._get_blog_prompt)
        prompt = prompt_generator(topic, research_data, audience, content_type, word_count)
        
        # Try primary AI provider (OpenAI)
        try:
            content = await self._generate_with_openai(prompt, platform, word_count)
            ai_model = 'gpt-4'
        except Exception as e:
            logger.warning(f"OpenAI generation failed: {str(e)}")
            try:
                # Try fallback AI provider (Anthropic)
                content = await self._generate_with_anthropic(prompt, platform, word_count)
                ai_model = 'claude-3-sonnet'
            except Exception as e2:
                logger.warning(f"Anthropic generation failed: {str(e2)}")
                # Use local fallback
                content = await self._generate_local_fallback(topic, platform, audience)
                ai_model = 'local-fallback'
        
        # Extract title, summary, and hashtags
        title = self._extract_title(content, platform)
        summary = self._extract_summary(content, platform)
        hashtags = self._extract_hashtags(content, platform)
        
        # Create generated content object
        generated_content = GeneratedContent(
            id=str(uuid.uuid4()),
            topic=topic,
            platform=platform,
            content=content,
            title=title,
            summary=summary,
            hashtags=hashtags,
            ai_model_used=ai_model,
            generation_timestamp=datetime.now(),
            metadata={
                'audience': audience,
                'content_type': content_type,
                'word_count': word_count,
                'research_insights': research_data.get('key_insights', []),
                'trending_aspects': research_data.get('trending_aspects', [])
            }
        )
        
        return generated_content
    
    async def _generate_with_openai(self, prompt: str, platform: str, word_count: Optional[int]) -> str:
        """Generate content using OpenAI models"""
        max_tokens = self._calculate_max_tokens(platform, word_count)
        
        response = openai.ChatCompletion.create(
            model="gpt-4",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=max_tokens,
            temperature=0.7,
            top_p=0.9
        )
        
        return response.choices[0].message.content.strip()
    
    async def _generate_with_anthropic(self, prompt: str, platform: str, word_count: Optional[int]) -> str:
        """Generate content using Anthropic models"""
        max_tokens = self._calculate_max_tokens(platform, word_count)
        
        response = anthropic_client.messages.create(
            model="claude-3-sonnet-20240229",
            max_tokens=max_tokens,
            temperature=0.7,
            messages=[{"role": "user", "content": prompt}]
        )
        
        return response.content[0].text.strip()
    
    async def _generate_local_fallback(self, topic: str, platform: str, audience: Dict[str, Any]) -> str:
        """Generate basic fallback content when AI services fail"""
        expertise_level = audience.get('expertise_level', 'intermediate')
        
        if platform == 'twitter':
            return f"🚀 Exciting developments in {topic}! Stay tuned for more insights. #AI #Innovation #Tech"
        elif platform == 'linkedin':
            return f"Professional insights on {topic}: Key trends and opportunities for {expertise_level} professionals. #ProfessionalDevelopment #Innovation"
        elif platform == 'newsletter':
            return f"Weekly Update: {topic}\n\nThis week we explore the latest developments in {topic} and what it means for {audience.get('demographics', 'professionals')}."
        else:
            return f"Comprehensive guide to {topic}: Understanding the fundamentals, current trends, and future outlook for {expertise_level} audiences."
    
    def _calculate_max_tokens(self, platform: str, word_count: Optional[int]) -> int:
        """Calculate appropriate max tokens based on platform and word count"""
        if word_count:
            return min(word_count * 1.5, 4000)  # Rough estimate
        
        # Platform-specific defaults
        platform_limits = {
            'twitter': 280,
            'linkedin': 1300,
            'newsletter': 2000,
            'blog': 3000,
            'medium': 4000
        }
        
        return platform_limits.get(platform, 2000)
    
    def _get_blog_prompt(
        self,
        topic: str,
        research_data: Dict[str, Any],
        audience: Dict[str, Any],
        content_type: str,
        word_count: Optional[int]
    ) -> str:
        """Generate blog post prompt"""
        insights = research_data.get('key_insights', [])
        trending = research_data.get('trending_aspects', [])
        
        return f"""
        Write a comprehensive blog post about "{topic}" for {audience.get('expertise_level', 'intermediate')} level readers.
        
        Target audience: {audience.get('demographics', 'professionals')}
        Interests: {', '.join(audience.get('interests', []))}
        Word count: {word_count or 1500} words
        
        Key insights to include:
        {chr(10).join(f"- {insight}" for insight in insights[:3])}
        
        Trending aspects to cover:
        {chr(10).join(f"- {trend}" for trend in trending[:3])}
        
        Requirements:
        1. Engaging introduction that hooks the reader
        2. Clear structure with headings and subheadings
        3. Practical examples and actionable insights
        4. SEO-optimized with relevant keywords
        5. Professional yet accessible tone
        6. Strong conclusion with call-to-action
        
        Format the response as a complete blog post ready for publishing.
        """
    
    def _get_twitter_prompt(
        self,
        topic: str,
        research_data: Dict[str, Any],
        audience: Dict[str, Any],
        content_type: str,
        word_count: Optional[int]
    ) -> str:
        """Generate Twitter post prompt"""
        insights = research_data.get('key_insights', [])
        
        return f"""
        Create an engaging Twitter thread about "{topic}" (max 280 characters per tweet, 3-5 tweets).
        
        Target audience: {audience.get('demographics', 'professionals')}
        Key insight to highlight: {insights[0] if insights else topic}
        
        Requirements:
        1. Hook the audience in the first tweet
        2. Share valuable insights in subsequent tweets
        3. Use relevant hashtags
        4. Include a call-to-action
        5. Make it shareable and engaging
        
        Format as a numbered thread with each tweet on a new line.
        """
    
    def _get_linkedin_prompt(
        self,
        topic: str,
        research_data: Dict[str, Any],
        audience: Dict[str, Any],
        content_type: str,
        word_count: Optional[int]
    ) -> str:
        """Generate LinkedIn post prompt"""
        insights = research_data.get('key_insights', [])
        
        return f"""
        Write a professional LinkedIn post about "{topic}" (max 1300 characters).
        
        Target audience: {audience.get('demographics', 'professionals')}
        Key insight: {insights[0] if insights else topic}
        
        Requirements:
        1. Professional and authoritative tone
        2. Start with a compelling hook
        3. Share valuable insights or observations
        4. Include relevant hashtags
        5. End with engagement question or call-to-action
        6. Optimize for LinkedIn algorithm
        
        Format as a complete LinkedIn post ready for publishing.
        """
    
    def _get_newsletter_prompt(
        self,
        topic: str,
        research_data: Dict[str, Any],
        audience: Dict[str, Any],
        content_type: str,
        word_count: Optional[int]
    ) -> str:
        """Generate newsletter content prompt"""
        insights = research_data.get('key_insights', [])
        trending = research_data.get('trending_aspects', [])
        
        return f"""
        Create newsletter content about "{topic}" for {audience.get('demographics', 'professionals')}.
        
        Word count: {word_count or 800} words
        Key insights: {', '.join(insights[:3])}
        Trending aspects: {', '.join(trending[:2])}
        
        Requirements:
        1. Newsletter-style introduction
        2. 2-3 main sections with insights
        3. Include trending developments
        4. Professional yet conversational tone
        5. Clear call-to-action
        6. Optimize for email engagement
        
        Format as newsletter content with clear sections.
        """
    
    def _get_medium_prompt(
        self,
        topic: str,
        research_data: Dict[str, Any],
        audience: Dict[str, Any],
        content_type: str,
        word_count: Optional[int]
    ) -> str:
        """Generate Medium article prompt"""
        insights = research_data.get('key_insights', [])
        trending = research_data.get('trending_aspects', [])
        
        return f"""
        Write a Medium article about "{topic}" for {audience.get('expertise_level', 'intermediate')} readers.
        
        Word count: {word_count or 2000} words
        Key insights: {', '.join(insights[:4])}
        Trending aspects: {', '.join(trending[:3])}
        
        Requirements:
        1. Medium-style engaging introduction
        2. Clear structure with subheadings
        3. Include personal insights and experiences
        4. Use Medium formatting (bold, italics, quotes)
        5. Include relevant images suggestions
        6. End with thought-provoking conclusion
        
        Format as a complete Medium article.
        """
    
    def _extract_title(self, content: str, platform: str) -> Optional[str]:
        """Extract title from generated content"""
        if platform == 'blog' or platform == 'medium':
            lines = content.split('\n')
            for line in lines:
                if line.strip() and not line.startswith('#'):
                    return line.strip()[:100]  # Limit title length
        return None
    
    def _extract_summary(self, content: str, platform: str) -> Optional[str]:
        """Extract summary from generated content"""
        if platform in ['blog', 'medium', 'newsletter']:
            # Take first paragraph as summary
            paragraphs = content.split('\n\n')
            if paragraphs:
                return paragraphs[0].strip()[:200]  # Limit summary length
        return None
    
    def _extract_hashtags(self, content: str, platform: str) -> List[str]:
        """Extract hashtags from generated content"""
        hashtags = []
        words = content.split()
        for word in words:
            if word.startswith('#') and len(word) > 1:
                hashtags.append(word)
        
        # Add platform-specific default hashtags if none found
        if not hashtags:
            platform_hashtags = {
                'twitter': ['#AI', '#Innovation', '#Tech'],
                'linkedin': ['#ProfessionalDevelopment', '#Innovation', '#Leadership'],
                'blog': ['#Technology', '#Innovation', '#DigitalTransformation'],
                'medium': ['#Technology', '#Innovation', '#FutureOfWork'],
                'newsletter': ['#WeeklyUpdate', '#Insights', '#Trends']
            }
            hashtags = platform_hashtags.get(platform, ['#Content', '#Insights'])
        
        return hashtags[:5]  # Limit to 5 hashtags

async def generate_content(event_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Main handler function for the AI content generation step
    This function is called by the Motia framework
    """
    try:
        logger.info("AI content generation step started")
        
        # Extract data from the event
        topic = event_data.get('topic', '')
        research_data = event_data.get('research_data', {})
        target_platforms = event_data.get('target_platforms', [])
        audience = event_data.get('audience', {})
        content_type = event_data.get('content_type', 'article')
        word_count = event_data.get('word_count')
        
        if not topic or not target_platforms:
            raise ValueError("Topic and target platforms are required")
        
        # Initialize content generator
        generator = ContentGenerator()
        
        # Generate content for all platforms
        generated_content = await generator.generate_content(
            topic, research_data, target_platforms, audience, content_type, word_count
        )
        
        # Convert dataclass objects to dicts for JSON serialization
        result = []
        for content in generated_content:
            content_dict = asdict(content)
            content_dict['generation_timestamp'] = content_dict['generation_timestamp'].isoformat()
            result.append(content_dict)
        
        logger.info("AI content generation step completed successfully")
        
        return {
            'status': 'success',
            'generated_content': result,
            'message': f'Generated content for {len(result)} platforms'
        }
        
    except Exception as e:
        logger.error(f"AI content generation step failed: {str(e)}")
        return {
            'status': 'error',
            'error': str(e),
            'message': 'Content generation failed'
        }

# For testing purposes
if __name__ == "__main__":
    # Test the content generation functionality
    async def test():
        test_data = {
            'topic': 'Machine Learning in Finance',
            'research_data': {
                'key_insights': [
                    'ML is revolutionizing risk assessment',
                    'Algorithmic trading is becoming mainstream',
                    'Regulatory compliance is a key challenge'
                ],
                'trending_aspects': [
                    'AI-powered fraud detection',
                    'Sustainable finance algorithms',
                    'Real-time market analysis'
                ]
            },
            'target_platforms': ['blog', 'twitter', 'linkedin'],
            'audience': {
                'demographics': 'Finance professionals',
                'interests': ['AI', 'finance', 'technology'],
                'expertise_level': 'intermediate'
            },
            'content_type': 'article',
            'word_count': 1500
        }
        
        result = await generate_content(test_data)
        print(json.dumps(result, indent=2))
    
    asyncio.run(test())
