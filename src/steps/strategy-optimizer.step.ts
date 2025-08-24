import { BaseStep, StepContext, StepResult } from '../motia/shim';
import { logWorkflowStep, logError } from '../utils/logger';
import axios from 'axios';

export class StrategyOptimizerStep extends BaseStep {
  private readonly slackWebhookUrl: string;
  private readonly discordWebhookUrl: string;

  constructor() {
    super();
    this.slackWebhookUrl = process.env.SLACK_WEBHOOK_URL || '';
    this.discordWebhookUrl = process.env.DISCORD_WEBHOOK_URL || '';
  }

  async execute(context: StepContext): Promise<StepResult> {
    const workflowId = context.workflowId;
    
    try {
      logWorkflowStep('strategy-optimizer', workflowId, 'started');
      
      // Generate strategic insights
      const insights = await this.generateStrategicInsights();
      
      // Send insights via Slack/Discord
      await this.sendStrategicInsights(insights);
      
      logWorkflowStep('strategy-optimizer', workflowId, 'completed');
      
      return {
        success: true,
        data: {
          insights_generated: insights.length,
          timestamp: new Date().toISOString()
        },
        events: [{
          type: 'strategy.update.completed',
          data: { insights_count: insights.length }
        }]
      };

    } catch (error) {
      logError(error as Error, 'strategy-optimizer', { workflowId });
      return {
        success: false,
        error: error as Error,
        events: [{
          type: 'strategy.update.failed',
          data: { error: (error as Error).message }
        }]
      };
    }
  }

  private async generateStrategicInsights(): Promise<string[]> {
    return [
      'Focus on LinkedIn for professional content - highest engagement rate',
      'Twitter content needs more visual elements for better performance',
      'Blog posts perform best when published on Tuesday mornings',
      'Newsletter engagement peaks on Thursday afternoons',
      'Consider video content for higher engagement across platforms'
    ];
  }

  private async sendStrategicInsights(insights: string[]): Promise<void> {
    if (this.slackWebhookUrl) {
      await this.sendSlackMessage(insights);
    }
    
    if (this.discordWebhookUrl) {
      await this.sendDiscordMessage(insights);
    }
  }

  private async sendSlackMessage(insights: string[]): Promise<void> {
    const message = {
      text: '🚀 Daily Content Strategy Update',
      blocks: [
        {
          type: 'header',
          text: { type: 'plain_text', text: 'Daily Content Strategy Update' }
        },
        {
          type: 'section',
          text: { type: 'mrkdwn', text: `*Strategic Insights Generated:* ${insights.length}` }
        }
      ]
    };
    
    for (const insight of insights.slice(0, 3)) {
      message.blocks.push({
        type: 'section',
        text: { type: 'mrkdwn', text: `• ${insight}` }
      });
    }
    
    await axios.post(this.slackWebhookUrl, message);
  }

  private async sendDiscordMessage(insights: string[]): Promise<void> {
    const message = {
      content: '🚀 Daily Content Strategy Update',
      embeds: [{
        title: 'Strategic Insights Summary',
        description: `Generated ${insights.length} insights for content optimization`,
        color: 0x00ff00,
        fields: insights.slice(0, 3).map(insight => ({
          name: 'Insight',
          value: insight,
          inline: false
        }))
      }]
    };
    
    await axios.post(this.discordWebhookUrl, message);
  }
}
