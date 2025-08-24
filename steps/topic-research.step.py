#!/usr/bin/env python3
"""
Topic Research Step - AI-powered content research and analysis
Subscribes to: content.request.received
Emits: content.research.completed
"""

import asyncio
import json
import logging
from datetime import datetime
from typing import Dict, List, Any, Optional
from dataclasses import dataclass, asdict
import requests
from bs4 import BeautifulSoup
from transformers import pipeline
import openai
from anthropic import Anthropic
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configure API clients
openai.api_key = os.getenv('OPENAI_API_KEY')
anthropic_client = Anthropic(api_key=os.getenv('ANTHROPIC_API_KEY'))

@dataclass
class Source:
    url: str
    title: str
    content: str
    credibility_score: float
    last_updated: datetime
    domain_authority: float

@dataclass
class CompetitorContent:
    platform: str
    title: str
    url: str
    engagement_metrics: Dict[str, Any]
    publish_date: datetime

@dataclass
class ResearchData:
    topic: str
    sources: List[Source]
    key_insights: List[str]
    trending_aspects: List[str]
    competitor_analysis: List[CompetitorContent]
    search_volume: Optional[int]
    difficulty_score: Optional[float]

class TopicResearcher:
    def __init__(self):
        self.search_apis = {
            'google': 'https://www.googleapis.com/customsearch/v1',
            'bing': 'https://api.bing.microsoft.com/v7.0/search',
            'duckduckgo': 'https://api.duckduckgo.com/'
        }
        
        # Initialize AI models
        self.sentiment_analyzer = pipeline("sentiment-analysis")
        self.summarizer = pipeline("summarization", model="facebook/bart-large-cnn")
        
    async def research_topic(self, topic: str, target_platforms: List[str]) -> ResearchData:
        """Main research method that orchestrates the entire research process"""
        logger.info(f"Starting research for topic: {topic}")
        
        try:
            # Parallel execution of research tasks
            tasks = [
                self._web_search(topic),
                self._scrape_top_results(topic),
                self._analyze_trending_aspects(topic),
                self._competitor_analysis(topic, target_platforms),
                self._ai_insight_extraction(topic)
            ]
            
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            # Process results and handle any exceptions
            web_results, scraped_content, trending, competitors, ai_insights = results
            
            # Combine and analyze all research data
            research_data = await self._synthesize_research(
                topic, web_results, scraped_content, trending, competitors, ai_insights
            )
            
            logger.info(f"Research completed for topic: {topic}")
            return research_data
            
        except Exception as e:
            logger.error(f"Error during research: {str(e)}")
            raise
    
    async def _web_search(self, topic: str) -> List[Dict[str, Any]]:
        """Perform web search using multiple search engines"""
        search_results = []
        
        # Google Custom Search
        if os.getenv('GOOGLE_SEARCH_API_KEY') and os.getenv('GOOGLE_SEARCH_ENGINE_ID'):
            try:
                params = {
                    'key': os.getenv('GOOGLE_SEARCH_API_KEY'),
                    'cx': os.getenv('GOOGLE_SEARCH_ENGINE_ID'),
                    'q': topic,
                    'num': 10
                }
                response = requests.get(self.search_apis['google'], params=params)
                if response.status_code == 200:
                    data = response.json()
                    search_results.extend(data.get('items', []))
            except Exception as e:
                logger.warning(f"Google search failed: {str(e)}")
        
        # Bing Search
        if os.getenv('BING_SEARCH_API_KEY'):
            try:
                headers = {'Ocp-Apim-Subscription-Key': os.getenv('BING_SEARCH_API_KEY')}
                params = {'q': topic, 'count': 10}
                response = requests.get(self.search_apis['bing'], headers=headers, params=params)
                if response.status_code == 200:
                    data = response.json()
                    search_results.extend(data.get('webPages', {}).get('value', []))
            except Exception as e:
                logger.warning(f"Bing search failed: {str(e)}")
        
        return search_results
    
    async def _scrape_top_results(self, topic: str) -> List[Source]:
        """Scrape content from top search results"""
        sources = []
        
        # This would typically use the search results from _web_search
        # For demonstration, we'll create some sample sources
        sample_urls = [
            f"https://example.com/article1?topic={topic}",
            f"https://example.com/article2?topic={topic}",
            f"https://example.com/article3?topic={topic}"
        ]
        
        for url in sample_urls:
            try:
                # In a real implementation, you would scrape actual URLs
                # For now, we'll create sample data
                source = Source(
                    url=url,
                    title=f"Sample Article about {topic}",
                    content=f"This is sample content about {topic} for demonstration purposes.",
                    credibility_score=0.8,
                    last_updated=datetime.now(),
                    domain_authority=75.0
                )
                sources.append(source)
            except Exception as e:
                logger.warning(f"Failed to scrape {url}: {str(e)}")
        
        return sources
    
    async def _analyze_trending_aspects(self, topic: str) -> List[str]:
        """Analyze trending aspects of the topic using AI"""
        try:
            # Use OpenAI to analyze trending aspects
            prompt = f"""
            Analyze the topic "{topic}" and identify the top 5 trending aspects or angles that are currently popular.
            Focus on:
            1. Recent developments
            2. Popular discussions
            3. Emerging trends
            4. Controversial points
            5. Viral angles
            
            Return only the trending aspects as a JSON array of strings.
            """
            
            response = openai.ChatCompletion.create(
                model="gpt-4",
                messages=[{"role": "user", "content": prompt}],
                max_tokens=300,
                temperature=0.7
            )
            
            trending_aspects = json.loads(response.choices[0].message.content)
            return trending_aspects if isinstance(trending_aspects, list) else []
            
        except Exception as e:
            logger.warning(f"AI trending analysis failed: {str(e)}")
            # Fallback to basic trending aspects
            return [
                f"Latest developments in {topic}",
                f"Popular discussions about {topic}",
                f"Emerging trends in {topic}",
                f"Controversial aspects of {topic}",
                f"Viral angles for {topic}"
            ]
    
    async def _competitor_analysis(self, topic: str, target_platforms: List[str]) -> List[CompetitorContent]:
        """Analyze competitor content across platforms"""
        competitors = []
        
        for platform in target_platforms:
            try:
                # In a real implementation, you would query platform APIs
                # For demonstration, we'll create sample competitor data
                competitor = CompetitorContent(
                    platform=platform,
                    title=f"Competitor content about {topic} on {platform}",
                    url=f"https://{platform}.com/competitor-{topic}",
                    engagement_metrics={
                        'views': 1000,
                        'likes': 150,
                        'shares': 50,
                        'comments': 25
                    },
                    publish_date=datetime.now()
                )
                competitors.append(competitor)
            except Exception as e:
                logger.warning(f"Competitor analysis failed for {platform}: {str(e)}")
        
        return competitors
    
    async def _ai_insight_extraction(self, topic: str) -> List[str]:
        """Extract key insights using AI models"""
        try:
            # Use Claude for deeper insight extraction
            prompt = f"""
            Analyze the topic "{topic}" and extract 5 key insights that would be valuable for content creation.
            Focus on:
            1. Core concepts and definitions
            2. Current relevance and importance
            3. Target audience pain points
            4. Unique angles or perspectives
            5. Actionable takeaways
            
            Return only the insights as a JSON array of strings.
            """
            
            response = anthropic_client.messages.create(
                model="claude-3-sonnet-20240229",
                max_tokens=400,
                messages=[{"role": "user", "content": prompt}]
            )
            
            insights = json.loads(response.content[0].text)
            return insights if isinstance(insights, list) else []
            
        except Exception as e:
            logger.warning(f"AI insight extraction failed: {str(e)}")
            # Fallback insights
            return [
                f"Understanding the fundamentals of {topic}",
                f"Current market trends related to {topic}",
                f"Common challenges people face with {topic}",
                f"Best practices for {topic}",
                f"Future outlook for {topic}"
            ]
    
    async def _synthesize_research(
        self,
        topic: str,
        web_results: List[Dict[str, Any]],
        scraped_content: List[Source],
        trending_aspects: List[str],
        competitors: List[CompetitorContent],
        ai_insights: List[str]
    ) -> ResearchData:
        """Synthesize all research data into a comprehensive research result"""
        
        # Calculate search volume (mock data for demonstration)
        search_volume = len(web_results) * 1000
        
        # Calculate difficulty score based on competition
        difficulty_score = min(1.0, len(competitors) * 0.2)
        
        # Create final research data
        research_data = ResearchData(
            topic=topic,
            sources=scraped_content,
            key_insights=ai_insights,
            trending_aspects=trending_aspects,
            competitor_analysis=competitors,
            search_volume=search_volume,
            difficulty_score=difficulty_score
        )
        
        return research_data

async def handle_research(event_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Main handler function for the topic research step
    This function is called by the Motia framework
    """
    try:
        logger.info("Topic research step started")
        
        # Extract data from the event
        topic = event_data.get('topic', '')
        target_platforms = event_data.get('target_platforms', [])
        audience = event_data.get('audience', {})
        
        if not topic:
            raise ValueError("Topic is required for research")
        
        # Initialize researcher and perform research
        researcher = TopicResearcher()
        research_data = await researcher.research_topic(topic, target_platforms)
        
        # Convert dataclass to dict for JSON serialization
        result = asdict(research_data)
        
        # Convert datetime objects to ISO strings
        for source in result['sources']:
            source['last_updated'] = source['last_updated'].isoformat()
        
        for competitor in result['competitor_analysis']:
            competitor['publish_date'] = competitor['publish_date'].isoformat()
        
        logger.info("Topic research step completed successfully")
        
        return {
            'status': 'success',
            'research_data': result,
            'message': f'Research completed for topic: {topic}'
        }
        
    except Exception as e:
        logger.error(f"Topic research step failed: {str(e)}")
        return {
            'status': 'error',
            'error': str(e),
            'message': 'Research failed'
        }

# For testing purposes
if __name__ == "__main__":
    # Test the research functionality
    async def test():
        test_data = {
            'topic': 'Artificial Intelligence in Healthcare',
            'target_platforms': ['blog', 'linkedin', 'twitter'],
            'audience': {
                'demographics': 'Healthcare professionals',
                'interests': ['AI', 'healthcare', 'technology'],
                'expertise_level': 'intermediate'
            }
        }
        
        result = await handle_research(test_data)
        print(json.dumps(result, indent=2))
    
    asyncio.run(test())
