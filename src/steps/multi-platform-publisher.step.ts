import { BaseStep, StepContext, StepResult } from '../motia/shim';
import { 
  PublishingResult, 
  PlatformMetrics, 
  GeneratedContent,
  Platform 
} from '../types';
import { logWorkflowStep, logError, logPerformance } from '../utils/logger';
import { 
  wordpressCircuitBreaker, 
  twitterCircuitBreaker, 
  linkedinCircuitBreaker 
} from '../utils/circuit-breaker';
import axios from 'axios';
import * as cron from 'node-cron';

export class MultiPlatformPublisherStep extends BaseStep {
  private readonly platformPublishers: Map<Platform, PlatformPublisher>;
  private readonly schedulingQueue: Map<string, ScheduledPublish> = new Map();

  constructor() {
    super();
    
    // Initialize platform-specific publishers
    this.platformPublishers = new Map([
      ['blog', new WordPressPublisher()],
      ['twitter', new TwitterPublisher()],
      ['linkedin', new LinkedInPublisher()],
      ['newsletter', new NewsletterPublisher()],
      ['medium', new MediumPublisher()]
    ]);

    // Start scheduling service
    this.startSchedulingService();
  }

  async execute(context: StepContext): Promise<StepResult> {
    const startTime = Date.now();
    const workflowId = context.workflowId;
    
    try {
      logWorkflowStep('multi-platform-publisher', workflowId, 'started');
      
      // Extract approved content from the event
      const approvedContent = context.eventData.approved_content as GeneratedContent[];
      if (!approvedContent || !Array.isArray(approvedContent)) {
        throw new Error('Invalid approved content data');
      }

      // Get publishing preferences
      const publishingPreferences = context.eventData.publishing_preferences || {};
      const publishImmediately = publishingPreferences.publish_immediately !== false;
      const scheduledTime = publishingPreferences.scheduled_time;
      const crossPlatformCoordination = publishingPreferences.cross_platform_coordination !== false;

      const publishingResults: PublishingResult[] = [];

      if (publishImmediately) {
        // Publish content immediately to all platforms
        for (const content of approvedContent) {
          const result = await this.publishContent(content, 'immediate');
          publishingResults.push(result);
        }
      } else if (scheduledTime) {
        // Schedule content for later publishing
        for (const content of approvedContent) {
          const result = await this.scheduleContent(content, scheduledTime, crossPlatformCoordination);
          publishingResults.push(result);
        }
      } else {
        // Queue content for manual publishing
        for (const content of approvedContent) {
          const result = await this.queueContent(content);
          publishingResults.push(result);
        }
      }

      // Handle cross-platform coordination if enabled
      if (crossPlatformCoordination && approvedContent.length > 1) {
        await this.coordinateCrossPlatformPublishing(approvedContent, publishingPreferences);
      }

      logWorkflowStep('multi-platform-publisher', workflowId, 'completed');
      
      const duration = Date.now() - startTime;
      logPerformance('multi-platform-publishing', duration, {
        contentCount: approvedContent.length,
        platforms: approvedContent.map(c => c.platform)
      });

      return {
        success: true,
        data: {
          publishing_results: publishingResults,
          total_published: publishingResults.filter(r => r.status === 'success').length,
          total_scheduled: publishingResults.filter(r => r.status === 'scheduled').length,
          total_failed: publishingResults.filter(r => r.status === 'failed').length
        },
        events: [{
          type: 'content.published',
          data: {
            publishing_results: publishingResults,
            summary: this.generatePublishingSummary(publishingResults)
          }
        }]
      };

    } catch (error) {
      logError(error as Error, 'multi-platform-publisher', { workflowId });
      logWorkflowStep('multi-platform-publisher', workflowId, 'failed');
      
      return {
        success: false,
        error: error as Error,
        events: [{
          type: 'content.publishing.failed',
          data: {
            error: (error as Error).message,
            reason: 'Multi-platform publishing failed'
          }
        }]
      };
    }
  }

  private async publishContent(content: GeneratedContent, timing: 'immediate' | 'scheduled'): Promise<PublishingResult> {
    const publisher = this.platformPublishers.get(content.platform as Platform);
    if (!publisher) {
      return {
        content_id: content.id,
        platform: content.platform as Platform,
        status: 'failed',
        error_message: `No publisher available for platform: ${content.platform}`,
        publish_timestamp: new Date()
      };
    }

    try {
      const result = await publisher.publish(content);
      return {
        content_id: content.id,
        platform: content.platform as Platform,
        published_url: result.url,
        publish_timestamp: new Date(),
        status: 'success',
        platform_metrics: result.metrics
      };
    } catch (error) {
      return {
        content_id: content.id,
        platform: content.platform as Platform,
        status: 'failed',
        error_message: (error as Error).message,
        publish_timestamp: new Date()
      };
    }
  }

  private async scheduleContent(
    content: GeneratedContent, 
    scheduledTime: Date, 
    crossPlatformCoordination: boolean
  ): Promise<PublishingResult> {
    const scheduledId = `${content.id}-${content.platform}`;
    
    const scheduledPublish: ScheduledPublish = {
      id: scheduledId,
      content,
      scheduledTime,
      crossPlatformCoordination,
      status: 'scheduled'
    };

    this.schedulingQueue.set(scheduledId, scheduledPublish);

    return {
      content_id: content.id,
      platform: content.platform as Platform,
      status: 'scheduled',
      publish_timestamp: scheduledTime
    };
  }

  private async queueContent(content: GeneratedContent): Promise<PublishingResult> {
    // Add content to manual publishing queue
    // This would typically store in a database or queue system
    
    return {
      content_id: content.id,
      platform: content.platform as Platform,
      status: 'scheduled',
      publish_timestamp: new Date()
    };
  }

  private async coordinateCrossPlatformPublishing(
    contentList: GeneratedContent[], 
    preferences: any
  ): Promise<void> {
    // Implement cross-platform publishing coordination
    // This could include:
    // - Staggered publishing times
    // - Cross-platform content adaptation
    // - Unified messaging across platforms
    
    const platforms = contentList.map(c => c.platform);
    const hasSocialMedia = platforms.some(p => ['twitter', 'linkedin'].includes(p));
    const hasBlog = platforms.includes('blog');
    
    if (hasSocialMedia && hasBlog) {
      // Coordinate blog and social media publishing
      await this.coordinateBlogAndSocialPublishing(contentList, preferences);
    }
  }

  private async coordinateBlogAndSocialPublishing(
    contentList: GeneratedContent[], 
    preferences: any
  ): Promise<void> {
    const blogContent = contentList.find(c => c.platform === 'blog');
    const socialContent = contentList.filter(c => ['twitter', 'linkedin'].includes(c.platform));
    
    if (blogContent && socialContent.length > 0) {
      // Publish blog first, then social media with links
      const blogResult = await this.publishContent(blogContent, 'immediate');
      
      if (blogResult.status === 'success' && blogResult.published_url) {
        // Update social media content with blog link
        for (const social of socialContent) {
          const updatedContent = this.addBlogLinkToSocialContent(social, blogResult.published_url);
          const updatedSocial = { ...social, content: updatedContent };
          await this.publishContent(updatedSocial, 'immediate');
        }
      }
    }
  }

  private addBlogLinkToSocialContent(socialContent: GeneratedContent, blogUrl: string): string {
    const platform = socialContent.platform;
    
    if (platform === 'twitter') {
      return `${socialContent.content}\n\nRead more: ${blogUrl}`;
    } else if (platform === 'linkedin') {
      return `${socialContent.content}\n\nFull article: ${blogUrl}`;
    }
    
    return socialContent.content;
  }

  private startSchedulingService(): void {
    // Check for scheduled content every minute
    cron.schedule('* * * * *', async () => {
      await this.processScheduledContent();
    });
  }

  private async processScheduledContent(): Promise<void> {
    const now = new Date();
    
    for (const [id, scheduled] of this.schedulingQueue.entries()) {
      if (scheduled.scheduledTime <= now && scheduled.status === 'scheduled') {
        try {
          scheduled.status = 'publishing';
          await this.publishContent(scheduled.content, 'scheduled');
          scheduled.status = 'completed';
          this.schedulingQueue.delete(id);
        } catch (error) {
          scheduled.status = 'failed';
          logError(error as Error, 'scheduled-publishing', { scheduledId: id });
        }
      }
    }
  }

  private generatePublishingSummary(results: PublishingResult[]): string {
    const successful = results.filter(r => r.status === 'success').length;
    const scheduled = results.filter(r => r.status === 'scheduled').length;
    const failed = results.filter(r => r.status === 'failed').length;
    
    if (failed > 0) {
      return `Publishing completed with ${successful} successful, ${scheduled} scheduled, and ${failed} failed`;
    } else if (scheduled > 0) {
      return `Content queued: ${successful} published immediately, ${scheduled} scheduled for later`;
    } else {
      return `All content published successfully to ${successful} platforms`;
    }
  }
}

// Platform-specific publisher implementations
abstract class PlatformPublisher {
  abstract publish(content: GeneratedContent): Promise<{ url: string; metrics: PlatformMetrics }>;
  
  protected formatContentForPlatform(content: GeneratedContent): string {
    // Platform-specific content formatting
    switch (content.platform) {
      case 'twitter':
        return this.formatForTwitter(content);
      case 'linkedin':
        return this.formatForLinkedIn(content);
      case 'blog':
        return this.formatForBlog(content);
      case 'newsletter':
        return this.formatForNewsletter(content);
      case 'medium':
        return this.formatForMedium(content);
      default:
        return content.content;
    }
  }

  private formatForTwitter(content: GeneratedContent): string {
    let formatted = content.content;
    
    // Add hashtags
    if (content.hashtags && content.hashtags.length > 0) {
      formatted += `\n\n${content.hashtags.join(' ')}`;
    }
    
    // Ensure character limit
    if (formatted.length > 280) {
      formatted = formatted.substring(0, 277) + '...';
    }
    
    return formatted;
  }

  private formatForLinkedIn(content: GeneratedContent): string {
    let formatted = content.content;
    
    // Add professional hashtags
    if (content.hashtags && content.hashtags.length > 0) {
      formatted += `\n\n${content.hashtags.join(' ')}`;
    }
    
    // Add engagement question if not present
    if (!formatted.includes('?') && !formatted.includes('What do you think')) {
      formatted += '\n\nWhat are your thoughts on this topic?';
    }
    
    return formatted;
  }

  private formatForBlog(content: GeneratedContent): string {
    let formatted = content.content;
    
    // Add meta description if summary exists
    if (content.summary) {
      formatted = `<!-- Meta Description: ${content.summary} -->\n\n${formatted}`;
    }
    
    // Add SEO tags
    if (content.hashtags && content.hashtags.length > 0) {
      formatted += `\n\n<!-- Tags: ${content.hashtags.join(', ')} -->`;
    }
    
    return formatted;
  }

  private formatForNewsletter(content: GeneratedContent): string {
    let formatted = content.content;
    
    // Add newsletter header
    if (content.title) {
      formatted = `# ${content.title}\n\n${formatted}`;
    }
    
    // Add call-to-action
    if (!formatted.includes('Subscribe') && !formatted.includes('Follow')) {
      formatted += '\n\n---\n\nStay updated with our latest insights!';
    }
    
    return formatted;
  }

  private formatForMedium(content: GeneratedContent): string {
    let formatted = content.content;
    
    // Add Medium-specific formatting
    if (content.title) {
      formatted = `# ${content.title}\n\n${formatted}`;
    }
    
    // Add Medium tags
    if (content.hashtags && content.hashtags.length > 0) {
      formatted += `\n\n**Tags:** ${content.hashtags.join(', ')}`;
    }
    
    return formatted;
  }
}

class WordPressPublisher extends PlatformPublisher {
  async publish(content: GeneratedContent): Promise<{ url: string; metrics: PlatformMetrics }> {
    const formattedContent = this.formatContentForPlatform(content);
    
    return await wordpressCircuitBreaker.execute(async () => {
      const response = await axios.post(`${process.env.WORDPRESS_URL}/wp-json/wp/v2/posts`, {
        title: content.title || content.topic,
        content: formattedContent,
        status: 'publish',
        categories: [1], // Default category
        tags: content.hashtags || []
      }, {
        auth: {
          username: process.env.WORDPRESS_USERNAME!,
          password: process.env.WORDPRESS_PASSWORD!
        }
      });
      
      return {
        url: response.data.link,
        metrics: {
          platform: 'blog',
          reach: 0, // Will be updated by performance tracker
          engagement: 0,
          clicks: 0,
          conversions: 0
        }
      };
    });
  }
}

class TwitterPublisher extends PlatformPublisher {
  async publish(content: GeneratedContent): Promise<{ url: string; metrics: PlatformMetrics }> {
    const formattedContent = this.formatContentForPlatform(content);
    
    return await twitterCircuitBreaker.execute(async () => {
      // This would use the Twitter API v2
      const response = await axios.post('https://api.twitter.com/2/tweets', {
        text: formattedContent
      }, {
        headers: {
          'Authorization': `Bearer ${process.env.TWITTER_BEARER_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });
      
      const tweetId = response.data.data.id;
      const tweetUrl = `https://twitter.com/user/status/${tweetId}`;
      
      return {
        url: tweetUrl,
        metrics: {
          platform: 'twitter',
          reach: 0,
          engagement: 0,
          clicks: 0,
          conversions: 0
        }
      };
    });
  }
}

class LinkedInPublisher extends PlatformPublisher {
  async publish(content: GeneratedContent): Promise<{ url: string; metrics: PlatformMetrics }> {
    const formattedContent = this.formatContentForPlatform(content);
    
    return await linkedinCircuitBreaker.execute(async () => {
      // This would use the LinkedIn API
      const response = await axios.post('https://api.linkedin.com/v2/ugcPosts', {
        author: `urn:li:person:${process.env.LINKEDIN_PERSON_ID}`,
        lifecycleState: 'PUBLISHED',
        specificContent: {
          'com.linkedin.ugc.ShareContent': {
            shareCommentary: {
              text: formattedContent
            },
            shareMediaCategory: 'NONE'
          }
        },
        visibility: {
          'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC'
        }
      }, {
        headers: {
          'Authorization': `Bearer ${process.env.LINKEDIN_ACCESS_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });
      
      return {
        url: `https://linkedin.com/posts/${response.data.id}`,
        metrics: {
          platform: 'linkedin',
          reach: 0,
          engagement: 0,
          clicks: 0,
          conversions: 0
        }
      };
    });
  }
}

class NewsletterPublisher extends PlatformPublisher {
  async publish(content: GeneratedContent): Promise<{ url: string; metrics: PlatformMetrics }> {
    const formattedContent = this.formatContentForPlatform(content);
    
    // This would typically integrate with email service providers like Mailchimp, SendGrid, etc.
    // For demonstration, we'll return a mock result
    
    return {
      url: `newsletter://${content.id}`,
      metrics: {
        platform: 'newsletter',
        reach: 0,
        engagement: 0,
        clicks: 0,
        conversions: 0
      }
    };
  }
}

class MediumPublisher extends PlatformPublisher {
  async publish(content: GeneratedContent): Promise<{ url: string; metrics: PlatformMetrics }> {
    const formattedContent = this.formatContentForPlatform(content);
    
    // This would use the Medium API
    // For demonstration, we'll return a mock result
    
    return {
      url: `https://medium.com/@user/${content.id}`,
      metrics: {
        platform: 'medium',
        reach: 0,
        engagement: 0,
        clicks: 0,
        conversions: 0
      }
    };
  }
}

interface ScheduledPublish {
  id: string;
  content: GeneratedContent;
  scheduledTime: Date;
  crossPlatformCoordination: boolean;
  status: 'scheduled' | 'publishing' | 'completed' | 'failed';
}
