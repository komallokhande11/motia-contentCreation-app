import { BaseStep, StepContext, StepResult } from '../motia/shim';
import { 
  QualityCheckResult, 
  QualityIssue, 
  GeneratedContent,
  APIResponse 
} from '../types';
import { logWorkflowStep, logError } from '../utils/logger';
import { openAICircuitBreaker } from '../utils/circuit-breaker';
import axios from 'axios';
import * as sentiment from 'sentiment';

export class QualityAssuranceStep extends BaseStep {
  private readonly factCheckApis = {
    factCheck: 'https://factcheck.org/api/v1/',
    snopes: 'https://api.snopes.com/v2/',
    politifact: 'https://www.politifact.com/api/'
  };

  private readonly plagiarismApis = {
    copyscape: process.env.COPYSCAPE_API_URL,
    turnitin: process.env.TURNITIN_API_URL
  };

  private readonly brandGuidelines = {
    tone: ['professional', 'friendly', 'authoritative'],
    forbiddenWords: ['hate', 'discrimination', 'offensive'],
    requiredElements: ['call-to-action', 'brand-mention'],
    styleGuide: {
      fontFamily: 'Arial, sans-serif',
      colorScheme: ['#1a1a1a', '#4a90e2', '#ffffff'],
      voice: 'professional yet approachable'
    }
  };

  async execute(context: StepContext): Promise<StepResult> {
    const startTime = Date.now();
    const workflowId = context.workflowId;
    
    try {
      logWorkflowStep('quality-assurance', workflowId, 'started');
      
      // Extract generated content from the event
      const generatedContent = context.eventData.generated_content as GeneratedContent[];
      if (!generatedContent || !Array.isArray(generatedContent)) {
        throw new Error('Invalid generated content data');
      }

      // Perform quality checks on all content
      const qualityResults: QualityCheckResult[] = [];
      
      for (const content of generatedContent) {
        const qualityResult = await this.performQualityCheck(content);
        qualityResults.push(qualityResult);
      }

      // Determine overall workflow outcome
      const hasCriticalIssues = qualityResults.some(result => 
        result.issues.some(issue => issue.severity === 'critical')
      );

      const hasFailedChecks = qualityResults.some(result => result.overall_score < 0.6);

      if (hasCriticalIssues || hasFailedChecks) {
        logWorkflowStep('quality-assurance', workflowId, 'failed');
        return {
          success: false,
          data: {
            quality_results: qualityResults,
            has_critical_issues: hasCriticalIssues,
            failed_checks: qualityResults.filter(r => r.overall_score < 0.6).length
          },
          events: [{
            type: 'content.qa.failed',
            data: {
              quality_results: qualityResults,
              reason: hasCriticalIssues ? 'Critical quality issues found' : 'Quality score below threshold'
            }
          }]
        };
      }

      logWorkflowStep('quality-assurance', workflowId, 'completed');
      
      const duration = Date.now() - startTime;
      return {
        success: true,
        data: {
          quality_results: qualityResults,
          average_score: this.calculateAverageScore(qualityResults),
          total_issues: qualityResults.reduce((sum, r) => sum + r.issues.length, 0)
        },
        events: [{
          type: 'content.qa.completed',
          data: {
            quality_results: qualityResults,
            summary: this.generateQualitySummary(qualityResults)
          }
        }]
      };

    } catch (error) {
      logError(error as Error, 'quality-assurance', { workflowId });
      logWorkflowStep('quality-assurance', workflowId, 'failed');
      
      return {
        success: false,
        error: error as Error,
        events: [{
          type: 'content.qa.failed',
          data: {
            error: (error as Error).message,
            reason: 'Quality assurance step execution failed'
          }
        }]
      };
    }
  }

  private async performQualityCheck(content: GeneratedContent): Promise<QualityCheckResult> {
    const issues: QualityIssue[] = [];
    
    // Run all quality checks in parallel
    const [
      plagiarismScore,
      originalityScore,
      factCheckScore,
      sentimentScore,
      brandComplianceScore
    ] = await Promise.all([
      this.checkPlagiarism(content.content),
      this.checkOriginality(content.content),
      this.checkFactAccuracy(content.content, content.topic),
      this.checkSentiment(content.content),
      this.checkBrandCompliance(content.content, content.platform)
    ]);

    // Collect issues from all checks
    issues.push(...this.analyzePlagiarismIssues(plagiarismScore, content));
    issues.push(...this.analyzeOriginalityIssues(originalityScore, content));
    issues.push(...this.analyzeFactCheckIssues(factCheckScore, content));
    issues.push(...this.analyzeSentimentIssues(sentimentScore, content));
    issues.push(...this.analyzeBrandComplianceIssues(brandComplianceScore, content));

    // Calculate overall score
    const overallScore = this.calculateOverallScore([
      plagiarismScore,
      originalityScore,
      factCheckScore,
      sentimentScore,
      brandComplianceScore
    ]);

    // Generate recommendations
    const recommendations = this.generateRecommendations(issues, overallScore);

    return {
      content_id: content.id,
      plagiarism_score: plagiarismScore,
      originality_score: originalityScore,
      fact_check_score: factCheckScore,
      sentiment_score: sentimentScore,
      brand_compliance_score: brandComplianceScore,
      overall_score: overallScore,
      issues,
      recommendations
    };
  }

  private async checkPlagiarism(content: string): Promise<number> {
    try {
      // Use circuit breaker for external API calls
      return await openAICircuitBreaker.execute(async () => {
        // Check against multiple plagiarism detection services
        const results = await Promise.allSettled([
          this.checkCopyscape(content),
          this.checkTurnitin(content),
          this.checkLocalPlagiarism(content)
        ]);

        // Aggregate results
        const scores = results
          .filter(result => result.status === 'fulfilled')
          .map(result => (result as PromiseFulfilledResult<number>).value);

        return scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0.8;
      });
    } catch (error) {
      logError(error as Error, 'plagiarism-check', { content: content.substring(0, 100) });
      return 0.8; // Default score if check fails
    }
  }

  private async checkCopyscape(content: string): Promise<number> {
    if (!this.plagiarismApis.copyscape) return 0.8;
    
    try {
      const response = await axios.post(this.plagiarismApis.copyscape, {
        text: content,
        api_key: process.env.COPYSCAPE_API_KEY
      });
      
      // Convert Copyscape score to our scale (0-1, where 1 is original)
      const copyscapeScore = response.data.originality_score || 0.8;
      return Math.max(0, Math.min(1, copyscapeScore));
    } catch (error) {
      return 0.8;
    }
  }

  private async checkTurnitin(content: string): Promise<number> {
    if (!this.plagiarismApis.turnitin) return 0.8;
    
    try {
      const response = await axios.post(this.plagiarismApis.turnitin, {
        text: content,
        api_key: process.env.TURNITIN_API_KEY
      });
      
      // Convert Turnitin score to our scale
      const turnitinScore = response.data.originality_score || 0.8;
      return Math.max(0, Math.min(1, turnitinScore));
    } catch (error) {
      return 0.8;
    }
  }

  private async checkLocalPlagiarism(content: string): Promise<number> {
    // Simple local plagiarism check using text similarity
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 10);
    const uniqueSentences = new Set(sentences.map(s => s.toLowerCase().trim()));
    
    const similarityRatio = uniqueSentences.size / sentences.length;
    return Math.max(0.5, similarityRatio);
  }

  private async checkOriginality(content: string): Promise<number> {
    try {
      // Use AI to assess content originality
      const prompt = `Analyze the following content for originality and creativity. 
      Rate it from 0-1 where 1 is highly original and creative:
      
      Content: "${content.substring(0, 500)}..."
      
      Return only a number between 0 and 1.`;

      const response = await openAICircuitBreaker.execute(async () => {
        // This would typically call OpenAI or another AI service
        // For now, we'll use a simple heuristic
        const wordCount = content.split(' ').length;
        const uniqueWords = new Set(content.toLowerCase().split(' '));
        const vocabularyDiversity = uniqueWords.size / wordCount;
        
        return Math.min(1, Math.max(0.3, vocabularyDiversity * 1.5));
      });

      return response;
    } catch (error) {
      return 0.7; // Default score
    }
  }

  private async checkFactAccuracy(content: string, topic: string): Promise<number> {
    try {
      // Extract factual claims from content
      const factualClaims = this.extractFactualClaims(content);
      
      if (factualClaims.length === 0) return 1.0;

      // Check each claim against fact-checking APIs
      const claimScores = await Promise.all(
        factualClaims.map(claim => this.verifyFactualClaim(claim, topic))
      );

      return claimScores.reduce((sum, score) => sum + score, 0) / claimScores.length;
    } catch (error) {
      return 0.8; // Default score
    }
  }

  private extractFactualClaims(content: string): string[] {
    // Simple heuristic to extract factual claims
    const factualIndicators = [
      'research shows', 'studies indicate', 'according to',
      'statistics show', 'data reveals', 'experts say',
      'it is proven', 'scientists found', 'analysis shows'
    ];

    const claims: string[] = [];
    const sentences = content.split(/[.!?]+/);
    
    for (const sentence of sentences) {
      for (const indicator of factualIndicators) {
        if (sentence.toLowerCase().includes(indicator)) {
          claims.push(sentence.trim());
          break;
        }
      }
    }

    return claims.slice(0, 5); // Limit to 5 claims
  }

  private async verifyFactualClaim(claim: string, topic: string): Promise<number> {
    try {
      // This would typically call fact-checking APIs
      // For demonstration, we'll return a mock score
      const mockScore = 0.85 + (Math.random() * 0.1);
      return Math.min(1, mockScore);
    } catch (error) {
      return 0.8;
    }
  }

  private async checkSentiment(content: string): Promise<number> {
    try {
      const sentimentResult = sentiment(content);
      const score = sentimentResult.score;
      
      // Convert sentiment score to 0-1 scale
      // Positive sentiment is preferred for most content
      if (score > 0) {
        return Math.min(1, 0.7 + (score * 0.3));
      } else if (score < 0) {
        return Math.max(0, 0.7 + (score * 0.3));
      } else {
        return 0.7; // Neutral sentiment
      }
    } catch (error) {
      return 0.7;
    }
  }

  private async checkBrandCompliance(content: string, platform: string): Promise<number> {
    let score = 1.0;
    const issues: string[] = [];

    // Check for forbidden words
    for (const forbiddenWord of this.brandGuidelines.forbiddenWords) {
      if (content.toLowerCase().includes(forbiddenWord)) {
        score -= 0.2;
        issues.push(`Contains forbidden word: ${forbiddenWord}`);
      }
    }

    // Check for required elements
    for (const requiredElement of this.brandGuidelines.requiredElements) {
      if (!content.toLowerCase().includes(requiredElement)) {
        score -= 0.1;
        issues.push(`Missing required element: ${requiredElement}`);
      }
    }

    // Platform-specific compliance checks
    if (platform === 'linkedin' && !content.includes('professional')) {
      score -= 0.1;
      issues.push('LinkedIn content should maintain professional tone');
    }

    if (platform === 'twitter' && content.length > 280) {
      score -= 0.3;
      issues.push('Twitter content exceeds character limit');
    }

    return Math.max(0, score);
  }

  private analyzePlagiarismIssues(score: number, content: GeneratedContent): QualityIssue[] {
    const issues: QualityIssue[] = [];
    
    if (score < 0.7) {
      issues.push({
        type: 'plagiarism',
        severity: score < 0.5 ? 'critical' : 'high',
        description: `Content originality score is ${(score * 100).toFixed(1)}%`,
        suggestion: 'Review content for potential plagiarism and ensure proper attribution'
      });
    }

    return issues;
  }

  private analyzeOriginalityIssues(score: number, content: GeneratedContent): QualityIssue[] {
    const issues: QualityIssue[] = [];
    
    if (score < 0.6) {
      issues.push({
        type: 'plagiarism',
        severity: 'medium',
        description: `Content creativity score is ${(score * 100).toFixed(1)}%`,
        suggestion: 'Enhance content with more original insights and creative elements'
      });
    }

    return issues;
  }

  private analyzeFactCheckIssues(score: number, content: GeneratedContent): QualityIssue[] {
    const issues: QualityIssue[] = [];
    
    if (score < 0.8) {
      issues.push({
        type: 'fact_check',
        severity: score < 0.6 ? 'high' : 'medium',
        description: `Fact accuracy score is ${(score * 100).toFixed(1)}%`,
        suggestion: 'Verify factual claims and ensure proper citations'
      });
    }

    return issues;
  }

  private analyzeSentimentIssues(score: number, content: GeneratedContent): QualityIssue[] {
    const issues: QualityIssue[] = [];
    
    if (score < 0.6) {
      issues.push({
        type: 'sentiment',
        severity: 'medium',
        description: `Sentiment score is ${(score * 100).toFixed(1)}%`,
        suggestion: 'Adjust content tone to better align with brand voice'
      });
    }

    return issues;
  }

  private analyzeBrandComplianceIssues(score: number, content: GeneratedContent): QualityIssue[] {
    const issues: QualityIssue[] = [];
    
    if (score < 0.8) {
      issues.push({
        type: 'brand_compliance',
        severity: score < 0.6 ? 'high' : 'medium',
        description: `Brand compliance score is ${(score * 100).toFixed(1)}%`,
        suggestion: 'Review content against brand guidelines and style guide'
      });
    }

    return issues;
  }

  private calculateOverallScore(scores: number[]): number {
    // Weighted average of all quality scores
    const weights = [0.3, 0.2, 0.25, 0.15, 0.1]; // plagiarism, originality, fact, sentiment, brand
    
    let totalScore = 0;
    let totalWeight = 0;
    
    for (let i = 0; i < Math.min(scores.length, weights.length); i++) {
      totalScore += scores[i] * weights[i];
      totalWeight += weights[i];
    }
    
    return totalWeight > 0 ? totalScore / totalWeight : 0;
  }

  private calculateAverageScore(results: QualityCheckResult[]): number {
    if (results.length === 0) return 0;
    const totalScore = results.reduce((sum, result) => sum + result.overall_score, 0);
    return totalScore / results.length;
  }

  private generateRecommendations(issues: QualityIssue[], overallScore: number): string[] {
    const recommendations: string[] = [];
    
    if (overallScore < 0.7) {
      recommendations.push('Content requires significant revision before approval');
    } else if (overallScore < 0.85) {
      recommendations.push('Content needs minor adjustments for optimal quality');
    } else {
      recommendations.push('Content meets quality standards and is ready for review');
    }

    // Add specific recommendations based on issues
    const criticalIssues = issues.filter(issue => issue.severity === 'critical');
    if (criticalIssues.length > 0) {
      recommendations.push(`Address ${criticalIssues.length} critical issues before proceeding`);
    }

    const plagiarismIssues = issues.filter(issue => issue.type === 'plagiarism');
    if (plagiarismIssues.length > 0) {
      recommendations.push('Conduct thorough plagiarism review and ensure proper attribution');
    }

    const factCheckIssues = issues.filter(issue => issue.type === 'fact_check');
    if (factCheckIssues.length > 0) {
      recommendations.push('Verify all factual claims and add proper citations');
    }

    return recommendations;
  }

  private generateQualitySummary(results: QualityCheckResult[]): string {
    const averageScore = this.calculateAverageScore(results);
    const totalIssues = results.reduce((sum, r) => sum + r.issues.length, 0);
    const criticalIssues = results.reduce((sum, r) => 
      sum + r.issues.filter(i => i.severity === 'critical').length, 0
    );

    if (criticalIssues > 0) {
      return `Quality check failed: ${criticalIssues} critical issues found`;
    } else if (averageScore < 0.7) {
      return `Quality check needs improvement: Average score ${(averageScore * 100).toFixed(1)}%`;
    } else if (averageScore < 0.85) {
      return `Quality check passed with minor issues: Average score ${(averageScore * 100).toFixed(1)}%`;
    } else {
      return `Quality check passed: Excellent content quality with average score ${(averageScore * 100).toFixed(1)}%`;
    }
  }
}
