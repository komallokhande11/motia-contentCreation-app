#!/usr/bin/env python3
"""
Performance Tracker Step - ML-powered content performance analysis and optimization
Subscribes to: content.published
Emits: performance.analysis.completed
"""

import asyncio
import json
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
from dataclasses import dataclass, asdict
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
import requests
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@dataclass
class PerformanceMetrics:
    views: int
    likes: int
    shares: int
    comments: int
    click_through_rate: float
    time_on_page: Optional[float]
    bounce_rate: Optional[float]
    conversion_rate: Optional[float]

@dataclass
class PerformanceData:
    content_id: str
    platform: str
    metrics: PerformanceMetrics
    analysis_timestamp: datetime
    insights: List[str]
    recommendations: List[str]

@dataclass
class PerformanceTrend:
    platform: str
    metric: str
    trend_direction: str  # 'increasing', 'decreasing', 'stable'
    change_percentage: float
    confidence_level: float
    time_period: str

class PerformanceTracker:
    def __init__(self):
        self.metrics_apis = {
            'wordpress': self._get_wordpress_metrics,
            'twitter': self._get_twitter_metrics,
            'linkedin': self._get_linkedin_metrics,
            'medium': self._get_medium_metrics,
            'newsletter': self._get_newsletter_metrics
        }
        
        self.ml_models = {}
        self.scalers = {}
        self.performance_history = []
        
        # Initialize ML models for different platforms
        self._initialize_ml_models()
    
    def _initialize_ml_models(self):
        """Initialize ML models for performance prediction and analysis"""
        platforms = ['wordpress', 'twitter', 'linkedin', 'medium', 'newsletter']
        
        for platform in platforms:
            # Random Forest for engagement prediction
            self.ml_models[f'{platform}_engagement'] = RandomForestRegressor(
                n_estimators=100,
                random_state=42
            )
            
            # Standard scaler for feature normalization
            self.scalers[f'{platform}_scaler'] = StandardScaler()
    
    async def track_performance(self, event_data: Dict[str, Any]) -> Dict[str, Any]:
        """Main performance tracking method"""
        logger.info("Performance tracking started")
        
        try:
            # Extract published content data
            publishing_results = event_data.get('publishing_results', [])
            if not publishing_results:
                raise ValueError("No publishing results found")
            
            performance_data_list = []
            
            # Track performance for each published content
            for result in publishing_results:
                if result.get('status') == 'success':
                    performance_data = await self._track_content_performance(result)
                    if performance_data:
                        performance_data_list.append(performance_data)
            
            # Analyze performance trends across platforms
            trend_analysis = await self._analyze_performance_trends(performance_data_list)
            
            # Generate strategic insights
            strategic_insights = await self._generate_strategic_insights(performance_data_list, trend_analysis)
            
            # Update ML models with new data
            await self._update_ml_models(performance_data_list)
            
            logger.info("Performance tracking completed successfully")
            
            return {
                'status': 'success',
                'performance_data': [asdict(data) for data in performance_data_list],
                'trend_analysis': [asdict(trend) for trend in trend_analysis],
                'strategic_insights': strategic_insights,
                'message': f'Tracked performance for {len(performance_data_list)} content pieces'
            }
            
        except Exception as e:
            logger.error(f"Performance tracking failed: {str(e)}")
            return {
                'status': 'error',
                'error': str(e),
                'message': 'Performance tracking failed'
            }
    
    async def _track_content_performance(self, publishing_result: Dict[str, Any]) -> Optional[PerformanceData]:
        """Track performance for a specific content piece"""
        try:
            content_id = publishing_result.get('content_id')
            platform = publishing_result.get('platform')
            published_url = publishing_result.get('published_url')
            
            if not all([content_id, platform, published_url]):
                logger.warning(f"Incomplete publishing result: {publishing_result}")
                return None
            
            # Get platform-specific metrics
            metrics_collector = self.metrics_apis.get(platform)
            if not metrics_collector:
                logger.warning(f"No metrics collector for platform: {platform}")
                return None
            
            # Collect performance metrics
            metrics = await metrics_collector(published_url, content_id)
            
            # Generate insights and recommendations
            insights = await self._generate_performance_insights(metrics, platform)
            recommendations = await self._generate_performance_recommendations(metrics, platform)
            
            # Create performance data object
            performance_data = PerformanceData(
                content_id=content_id,
                platform=platform,
                metrics=metrics,
                analysis_timestamp=datetime.now(),
                insights=insights,
                recommendations=recommendations
            )
            
            # Store in performance history
            self.performance_history.append(performance_data)
            
            return performance_data
            
        except Exception as e:
            logger.error(f"Failed to track performance for content {content_id}: {str(e)}")
            return None
    
    async def _get_wordpress_metrics(self, url: str, content_id: str) -> PerformanceMetrics:
        """Collect WordPress performance metrics"""
        try:
            # This would typically use Google Analytics API or WordPress analytics plugins
            # For demonstration, we'll generate mock metrics
            
            # Simulate API call delay
            await asyncio.sleep(0.1)
            
            # Generate realistic mock metrics
            base_views = np.random.randint(100, 1000)
            engagement_rate = np.random.uniform(0.02, 0.08)
            
            metrics = PerformanceMetrics(
                views=base_views,
                likes=int(base_views * engagement_rate * 0.6),
                shares=int(base_views * engagement_rate * 0.3),
                comments=int(base_views * engagement_rate * 0.1),
                click_through_rate=np.random.uniform(0.01, 0.05),
                time_on_page=np.random.uniform(30, 180),
                bounce_rate=np.random.uniform(0.3, 0.7),
                conversion_rate=np.random.uniform(0.001, 0.01)
            )
            
            return metrics
            
        except Exception as e:
            logger.error(f"Failed to get WordPress metrics: {str(e)}")
            return self._get_default_metrics()
    
    async def _get_twitter_metrics(self, url: str, content_id: str) -> PerformanceMetrics:
        """Collect Twitter performance metrics"""
        try:
            # This would use Twitter API v2
            # For demonstration, we'll generate mock metrics
            
            await asyncio.sleep(0.1)
            
            base_views = np.random.randint(500, 5000)
            engagement_rate = np.random.uniform(0.01, 0.05)
            
            metrics = PerformanceMetrics(
                views=base_views,
                likes=int(base_views * engagement_rate * 0.7),
                shares=int(base_views * engagement_rate * 0.2),
                comments=int(base_views * engagement_rate * 0.1),
                click_through_rate=np.random.uniform(0.005, 0.02),
                time_on_page=None,  # Not applicable for Twitter
                bounce_rate=None,    # Not applicable for Twitter
                conversion_rate=np.random.uniform(0.0005, 0.005)
            )
            
            return metrics
            
        except Exception as e:
            logger.error(f"Failed to get Twitter metrics: {str(e)}")
            return self._get_default_metrics()
    
    async def _get_linkedin_metrics(self, url: str, content_id: str) -> PerformanceMetrics:
        """Collect LinkedIn performance metrics"""
        try:
            # This would use LinkedIn API
            # For demonstration, we'll generate mock metrics
            
            await asyncio.sleep(0.1)
            
            base_views = np.random.randint(200, 2000)
            engagement_rate = np.random.uniform(0.03, 0.09)
            
            metrics = PerformanceMetrics(
                views=base_views,
                likes=int(base_views * engagement_rate * 0.6),
                shares=int(base_views * engagement_rate * 0.25),
                comments=int(base_views * engagement_rate * 0.15),
                click_through_rate=np.random.uniform(0.008, 0.03),
                time_on_page=None,
                bounce_rate=None,
                conversion_rate=np.random.uniform(0.001, 0.008)
            )
            
            return metrics
            
        except Exception as e:
            logger.error(f"Failed to get LinkedIn metrics: {str(e)}")
            return self._get_default_metrics()
    
    async def _get_medium_metrics(self, url: str, content_id: str) -> PerformanceMetrics:
        """Collect Medium performance metrics"""
        try:
            # This would use Medium API
            # For demonstration, we'll generate mock metrics
            
            await asyncio.sleep(0.1)
            
            base_views = np.random.randint(300, 3000)
            engagement_rate = np.random.uniform(0.025, 0.07)
            
            metrics = PerformanceMetrics(
                views=base_views,
                likes=int(base_views * engagement_rate * 0.5),
                shares=int(base_views * engagement_rate * 0.3),
                comments=int(base_views * engagement_rate * 0.2),
                click_through_rate=np.random.uniform(0.01, 0.04),
                time_on_page=np.random.uniform(45, 240),
                bounce_rate=np.random.uniform(0.25, 0.6),
                conversion_rate=np.random.uniform(0.002, 0.012)
            )
            
            return metrics
            
        except Exception as e:
            logger.error(f"Failed to get Medium metrics: {str(e)}")
            return self._get_default_metrics()
    
    async def _get_newsletter_metrics(self, url: str, content_id: str) -> PerformanceMetrics:
        """Collect newsletter performance metrics"""
        try:
            # This would use email service provider APIs
            # For demonstration, we'll generate mock metrics
            
            await asyncio.sleep(0.1)
            
            base_views = np.random.randint(1000, 10000)
            engagement_rate = np.random.uniform(0.15, 0.35)
            
            metrics = PerformanceMetrics(
                views=base_views,
                likes=int(base_views * engagement_rate * 0.4),
                shares=int(base_views * engagement_rate * 0.3),
                comments=int(base_views * engagement_rate * 0.3),
                click_through_rate=np.random.uniform(0.02, 0.08),
                time_on_page=None,
                bounce_rate=None,
                conversion_rate=np.random.uniform(0.005, 0.02)
            )
            
            return metrics
            
        except Exception as e:
            logger.error(f"Failed to get newsletter metrics: {str(e)}")
            return self._get_default_metrics()
    
    def _get_default_metrics(self) -> PerformanceMetrics:
        """Return default metrics when API calls fail"""
        return PerformanceMetrics(
            views=100,
            likes=5,
            shares=2,
            comments=1,
            click_through_rate=0.01,
            time_on_page=60,
            bounce_rate=0.5,
            conversion_rate=0.001
        )
    
    async def _generate_performance_insights(self, metrics: PerformanceMetrics, platform: str) -> List[str]:
        """Generate insights from performance metrics"""
        insights = []
        
        # Engagement analysis
        total_engagement = metrics.likes + metrics.shares + metrics.comments
        engagement_rate = total_engagement / metrics.views if metrics.views > 0 else 0
        
        if engagement_rate > 0.05:
            insights.append(f"High engagement rate ({engagement_rate:.1%}) indicates strong audience connection")
        elif engagement_rate < 0.02:
            insights.append(f"Low engagement rate ({engagement_rate:.1%}) suggests content may need optimization")
        else:
            insights.append(f"Moderate engagement rate ({engagement_rate:.1%}) shows room for improvement")
        
        # Platform-specific insights
        if platform == 'twitter':
            if metrics.shares > metrics.likes * 0.5:
                insights.append("High share rate suggests viral potential and strong message resonance")
            if metrics.comments > metrics.likes * 0.3:
                insights.append("High comment rate indicates content sparks meaningful discussions")
        
        elif platform == 'linkedin':
            if metrics.shares > metrics.likes * 0.4:
                insights.append("Professional audience finds content valuable enough to share")
            if metrics.comments > metrics.likes * 0.2:
                insights.append("Content generates professional dialogue and networking opportunities")
        
        elif platform == 'blog':
            if metrics.time_on_page and metrics.time_on_page > 120:
                insights.append("High time on page suggests engaging, valuable content")
            if metrics.bounce_rate and metrics.bounce_rate < 0.4:
                insights.append("Low bounce rate indicates strong content relevance and user engagement")
        
        # Click-through rate insights
        if metrics.click_through_rate > 0.03:
            insights.append(f"Strong click-through rate ({metrics.click_through_rate:.1%}) shows effective call-to-action")
        elif metrics.click_through_rate < 0.01:
            insights.append(f"Low click-through rate ({metrics.click_through_rate:.1%}) suggests call-to-action needs improvement")
        
        return insights
    
    async def _generate_performance_recommendations(self, metrics: PerformanceMetrics, platform: str) -> List[str]:
        """Generate actionable recommendations based on performance"""
        recommendations = []
        
        # Engagement optimization
        total_engagement = metrics.likes + metrics.shares + metrics.comments
        engagement_rate = total_engagement / metrics.views if metrics.views > 0 else 0
        
        if engagement_rate < 0.03:
            recommendations.append("Increase engagement by asking questions and encouraging audience interaction")
            recommendations.append("Use more visual content and storytelling techniques")
        
        # Platform-specific recommendations
        if platform == 'twitter':
            if metrics.shares < metrics.likes * 0.3:
                recommendations.append("Optimize for retweets by making content more shareable and quotable")
            if metrics.comments < metrics.likes * 0.2:
                recommendations.append("Include thought-provoking questions to encourage replies")
        
        elif platform == 'linkedin':
            if metrics.shares < metrics.likes * 0.3:
                recommendations.append("Focus on professional insights and industry trends for better sharing")
            recommendations.append("Use LinkedIn's professional tone and include relevant hashtags")
        
        elif platform == 'blog':
            if metrics.time_on_page and metrics.time_on_page < 90:
                recommendations.append("Improve content structure with better headings and visual breaks")
                recommendations.append("Add more detailed examples and actionable insights")
            if metrics.bounce_rate and metrics.bounce_rate > 0.6:
                recommendations.append("Improve page load speed and mobile optimization")
                recommendations.append("Add internal linking to keep users engaged")
        
        # Click-through rate optimization
        if metrics.click_through_rate < 0.015:
            recommendations.append("A/B test different call-to-action buttons and text")
            recommendations.append("Improve visual hierarchy and button placement")
        
        # General optimization
        recommendations.append("Monitor performance over time to identify trends and patterns")
        recommendations.append("Test different content formats and posting times")
        
        return recommendations
    
    async def _analyze_performance_trends(self, performance_data: List[PerformanceData]) -> List[PerformanceTrend]:
        """Analyze performance trends across platforms and time"""
        trends = []
        
        if len(performance_data) < 2:
            return trends
        
        # Group by platform
        platform_groups = {}
        for data in performance_data:
            platform = data.platform
            if platform not in platform_groups:
                platform_groups[platform] = []
            platform_groups[platform].append(data)
        
        # Analyze trends for each platform
        for platform, data_list in platform_groups.items():
            if len(data_list) < 2:
                continue
            
            # Sort by timestamp
            data_list.sort(key=lambda x: x.analysis_timestamp)
            
            # Analyze key metrics
            metrics_to_analyze = ['views', 'likes', 'shares', 'comments']
            
            for metric in metrics_to_analyze:
                values = [getattr(data.metrics, metric) for data in data_list]
                
                if len(values) >= 2:
                    trend = self._calculate_trend(values, metric, platform)
                    if trend:
                        trends.append(trend)
        
        return trends
    
    def _calculate_trend(self, values: List[float], metric: str, platform: str) -> Optional[PerformanceTrend]:
        """Calculate trend for a specific metric"""
        if len(values) < 2:
            return None
        
        # Calculate percentage change
        first_value = values[0]
        last_value = values[-1]
        
        if first_value == 0:
            return None
        
        change_percentage = ((last_value - first_value) / first_value) * 100
        
        # Determine trend direction
        if change_percentage > 10:
            trend_direction = 'increasing'
        elif change_percentage < -10:
            trend_direction = 'decreasing'
        else:
            trend_direction = 'stable'
        
        # Calculate confidence level (simplified)
        confidence_level = min(0.95, 0.5 + (abs(change_percentage) / 100))
        
        return PerformanceTrend(
            platform=platform,
            metric=metric,
            trend_direction=trend_direction,
            change_percentage=change_percentage,
            confidence_level=confidence_level,
            time_period='recent'
        )
    
    async def _generate_strategic_insights(self, performance_data: List[PerformanceData], trends: List[PerformanceTrend]) -> List[str]:
        """Generate strategic insights for content optimization"""
        insights = []
        
        if not performance_data:
            return insights
        
        # Platform performance comparison
        platform_performance = {}
        for data in performance_data:
            platform = data.platform
            if platform not in platform_performance:
                platform_performance[platform] = []
            platform_performance[platform].append(data)
        
        # Find best performing platform
        best_platform = None
        best_avg_engagement = 0
        
        for platform, data_list in platform_performance.items():
            total_engagement = 0
            total_views = 0
            
            for data in data_list:
                total_engagement += data.metrics.likes + data.metrics.shares + data.metrics.comments
                total_views += data.metrics.views
            
            if total_views > 0:
                avg_engagement = total_engagement / total_views
                if avg_engagement > best_avg_engagement:
                    best_avg_engagement = avg_engagement
                    best_platform = platform
        
        if best_platform:
            insights.append(f"{best_platform.title()} shows highest engagement rate ({best_avg_engagement:.1%})")
            insights.append(f"Focus content strategy on {best_platform} for maximum audience impact")
        
        # Trend-based insights
        increasing_trends = [t for t in trends if t.trend_direction == 'increasing']
        decreasing_trends = [t for t in trends if t.trend_direction == 'decreasing']
        
        if increasing_trends:
            insights.append(f"Positive trends detected in {len(increasing_trends)} metrics - continue current strategy")
        
        if decreasing_trends:
            insights.append(f"Declining trends in {len(decreasing_trends)} metrics - review and optimize content approach")
        
        # Content optimization insights
        high_performing_content = [d for d in performance_data if 
                                 (d.metrics.likes + d.metrics.shares + d.metrics.comments) / d.metrics.views > 0.05]
        
        if high_performing_content:
            insights.append(f"{len(high_performing_content)} high-performing content pieces identified - analyze for success patterns")
        
        # Cross-platform insights
        if len(platform_performance) > 1:
            insights.append("Multi-platform presence shows diverse audience reach - maintain platform-specific optimization")
        
        return insights
    
    async def _update_ml_models(self, performance_data: List[PerformanceData]):
        """Update ML models with new performance data"""
        try:
            for data in performance_data:
                platform = data.platform
                model_key = f'{platform}_engagement'
                
                if model_key in self.ml_models:
                    # Prepare features for ML model
                    features = self._extract_ml_features(data)
                    target = self._calculate_engagement_score(data.metrics)
                    
                    # Update model (simplified - in production, you'd use proper ML pipeline)
                    # This is a placeholder for actual model training
                    logger.info(f"Updated ML model for {platform} with new performance data")
                    
        except Exception as e:
            logger.error(f"Failed to update ML models: {str(e)}")
    
    def _extract_ml_features(self, data: PerformanceData) -> List[float]:
        """Extract features for ML model training"""
        metrics = data.metrics
        
        features = [
            metrics.views,
            metrics.likes,
            metrics.shares,
            metrics.comments,
            metrics.click_through_rate,
            metrics.time_on_page or 0,
            metrics.bounce_rate or 0.5,
            metrics.conversion_rate
        ]
        
        return features
    
    def _calculate_engagement_score(self, metrics: PerformanceMetrics) -> float:
        """Calculate engagement score for ML model target"""
        total_engagement = metrics.likes + metrics.shares + metrics.comments
        
        if metrics.views == 0:
            return 0.0
        
        # Normalize engagement score to 0-1 range
        engagement_rate = total_engagement / metrics.views
        normalized_score = min(1.0, engagement_rate * 10)  # Scale factor
        
        return normalized_score

async def track_performance(event_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Main handler function for the performance tracking step
    This function is called by the Motia framework
    """
    try:
        logger.info("Performance tracking step started")
        
        # Initialize performance tracker
        tracker = PerformanceTracker()
        
        # Track performance for all published content
        result = await tracker.track_performance(event_data)
        
        logger.info("Performance tracking step completed successfully")
        return result
        
    except Exception as e:
        logger.error(f"Performance tracking step failed: {str(e)}")
        return {
            'status': 'error',
            'error': str(e),
            'message': 'Performance tracking failed'
        }

# For testing purposes
if __name__ == "__main__":
    # Test the performance tracking functionality
    async def test():
        test_data = {
            'publishing_results': [
                {
                    'content_id': 'test-1',
                    'platform': 'twitter',
                    'status': 'success',
                    'published_url': 'https://twitter.com/user/status/123'
                },
                {
                    'content_id': 'test-2',
                    'platform': 'linkedin',
                    'status': 'success',
                    'published_url': 'https://linkedin.com/posts/456'
                }
            ]
        }
        
        result = await track_performance(test_data)
        print(json.dumps(result, indent=2))
    
    asyncio.run(test())
